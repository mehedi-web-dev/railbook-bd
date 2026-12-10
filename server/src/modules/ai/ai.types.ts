export type AiChatRole = 'user' | 'model';

export interface AiHistoryMessage {
  role: AiChatRole;
  text: string;
}

export interface AiChatInput {
  message: string;
  history?: AiHistoryMessage[];
  language?: 'en' | 'bn';
}

export interface AiToolExecutionContext {
  userId?: string;
}

export interface AiToolTrace {
  tool: string;
  success: boolean;
}

export interface AiChatResponse {
  reply: string;
  model: string;
  toolsUsed: string[];
  disclaimer: string;
}
