import { z } from 'zod';
import { basePaginationQuerySchema } from '../../utils/validation.js';
import { TICKET_STATUSES } from './ticket.model.js';

export const ticketReferenceParamSchema = z.object({
  params: z.object({
    ticketReference: z
      .string()
      .trim()
      .min(6, 'Invalid ticket reference')
      .max(64, 'Invalid ticket reference'),
  }),
});

export const verifyTicketPublicSchema = z.object({
  params: z.object({
    ticketReference: z
      .string()
      .trim()
      .min(6, 'Invalid ticket reference')
      .max(64, 'Invalid ticket reference'),
  }),
  query: z.object({
    token: z.string().trim().min(16).max(128).optional(),
  }),
});

export const listMyTicketsSchema = z.object({
  query: basePaginationQuerySchema.extend({
    ticketStatus: z.enum(TICKET_STATUSES).optional(),
  }),
});

export const adminListTicketsSchema = z.object({
  query: basePaginationQuerySchema.extend({
    search: z.string().trim().max(100).optional(),
    ticketStatus: z.enum(TICKET_STATUSES).optional(),
  }),
});
