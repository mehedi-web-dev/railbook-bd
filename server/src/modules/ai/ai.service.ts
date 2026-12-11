import { GoogleGenAI, type Content } from '@google/genai';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  AI_PLATFORM_DISCLAIMER,
  buildRailBookSystemInstruction,
} from './ai.prompts.js';
import { AI_TOOL_DECLARATIONS, executeAiTool } from './ai.tools.js';
import type { AiChatInput, AiChatResponse } from './ai.types.js';

const MAX_TOOL_ROUNDS = 4;

export interface GeminiClientLike {
  models: {
    generateContent: (params: {
      model: string;
      contents: Content[];
      config?: Record<string, unknown>;
    }) => Promise<{
      text?: string;
      candidates?: Array<{
        content?: Content;
      }>;
      functionCalls?: Array<{
        id?: string;
        name?: string;
        args?: Record<string, unknown>;
      }>;
    }>;
  };
}

let testClientOverride: GeminiClientLike | null = null;

export function setGeminiClientForTest(client: GeminiClientLike | null): void {
  testClientOverride = client;
}

function getGeminiClient(): GeminiClientLike {
  if (testClientOverride) {
    return testClientOverride;
  }

  const apiKey =
    env.NODE_ENV === 'test'
      ? process.env.GEMINI_API_KEY?.trim()
      : process.env.GEMINI_API_KEY?.trim() || env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new ApiError(
      503,
      'RailBook AI is currently unavailable because GEMINI_API_KEY is not configured.'
    );
  }

  return new GoogleGenAI({ apiKey }) as unknown as GeminiClientLike;
}

function mapGeminiError(err: unknown): ApiError {
  if (err instanceof ApiError) {
    return err;
  }
  const msg = err instanceof Error ? err.message : '';
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : 0;

  if (env.NODE_ENV !== 'test') {
    const safeMsg = msg.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]');
    console.error(
      JSON.stringify({
        event: 'ai_chat_error',
        name: err instanceof Error ? err.name : 'UnknownError',
        status: status || undefined,
        message: safeMsg.slice(0, 500),
      })
    );
  }

  if (err instanceof Error && err.name === 'AbortError') {
    return new ApiError(
      504,
      'RailBook AI timed out while waiting for a response. Please try again.'
    );
  }
  if (status === 401 || status === 403 || /API_KEY_INVALID/i.test(msg)) {
    return new ApiError(
      503,
      'RailBook AI is currently unavailable due to an invalid or unauthorized provider configuration.'
    );
  }
  if (status === 404) {
    return new ApiError(
      502,
      'Configured Gemini model is unavailable or unsupported. Please check GEMINI_MODEL.'
    );
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(msg)) {
    return new ApiError(
      429,
      'RailBook AI is temporarily busy due to provider rate limits. Please try again shortly.'
    );
  }

  return new ApiError(
    502,
    'Unable to get a response from RailBook AI right now. Please try again later.'
  );
}

export const aiService = {
  async chat(
    input: AiChatInput,
    context: { userId?: string }
  ): Promise<AiChatResponse> {
    const client = getGeminiClient();
    const model = process.env.GEMINI_MODEL?.trim() || env.GEMINI_MODEL;
    const systemInstruction = buildRailBookSystemInstruction(input.language);

    const contents: Content[] = [
      ...(input.history ?? []).map((item) => ({
        role: item.role,
        parts: [{ text: item.text }],
      })),
      {
        role: 'user',
        parts: [{ text: input.message }],
      },
    ];

    const toolsUsed: string[] = [];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.GEMINI_TIMEOUT_MS);

    try {
      for (let round = 0; round < MAX_TOOL_ROUNDS; round += 1) {
        const response = await client.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: AI_TOOL_DECLARATIONS }],
            maxOutputTokens: env.GEMINI_MAX_OUTPUT_TOKENS,
            temperature: 0.3,
            abortSignal: controller.signal,
          },
        });

        const calls = response.functionCalls ?? [];
        if (calls.length === 0) {
          const reply = response.text?.trim();
          if (!reply) {
            throw new ApiError(
              502,
              'RailBook AI returned an empty response. Please try rephrasing your question.'
            );
          }

          if (env.NODE_ENV !== 'test') {
            console.log(
              JSON.stringify({
                event: 'ai_chat_completed',
                model,
                toolsUsed,
                authenticated: Boolean(context.userId),
              })
            );
          }

          return {
            reply,
            model,
            toolsUsed,
            disclaimer: AI_PLATFORM_DISCLAIMER,
          };
        }

        // Preserve the model's exact candidate content (including thoughtSignature
        // and thought parts required by Gemini 3.x tool calling).
        const candidateContent = response.candidates?.[0]?.content;
        if (candidateContent) {
          contents.push(candidateContent);
        } else {
          const modelParts = calls.map((call) => ({
            functionCall: {
              ...(call.id ? { id: call.id } : {}),
              name: call.name ?? 'unknown',
              args: call.args ?? {},
            },
          }));
          contents.push({ role: 'model', parts: modelParts });
        }

        const responseParts = [];
        for (const call of calls) {
          const toolName = call.name ?? 'unknown';
          toolsUsed.push(toolName);
          let result: Record<string, unknown>;
          try {
            result = await executeAiTool(toolName, call.args ?? {}, context);
          } catch (toolErr) {
            if (env.NODE_ENV !== 'test') {
              console.error(
                JSON.stringify({
                  event: 'ai_tool_error',
                  toolName,
                  message:
                    toolErr instanceof Error ? toolErr.message : 'Tool failed',
                })
              );
            }
            result = {
              ok: false,
              error:
                'Railway data is temporarily unavailable. Please advise the user politely without inventing schedules or fares.',
            };
          }
          responseParts.push({
            functionResponse: {
              ...(call.id ? { id: call.id } : {}),
              name: toolName,
              response: result,
            },
          });
        }
        contents.push({ role: 'user', parts: responseParts });
      }

      throw new ApiError(
        502,
        'RailBook AI exceeded the maximum tool lookup steps. Please ask a simpler question.'
      );
    } catch (error) {
      throw mapGeminiError(error);
    } finally {
      clearTimeout(timer);
    }
  },
};
