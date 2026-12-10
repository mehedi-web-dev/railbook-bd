import { z } from 'zod';

const historyItemSchema = z.object({
  role: z.enum(['user', 'model']),
  text: z.string().trim().min(1).max(2000),
});

export const aiChatSchema = z.object({
  body: z.object({
    message: z
      .string()
      .trim()
      .min(1, 'Message cannot be empty')
      .max(1000, 'Message must be 1000 characters or fewer'),
    history: z
      .array(historyItemSchema)
      .max(12, 'Conversation history is limited to 12 messages')
      .optional()
      .default([]),
    language: z.enum(['en', 'bn']).optional(),
  }),
});
