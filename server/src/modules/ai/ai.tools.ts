import { Type, type FunctionDeclaration } from '@google/genai';
import { z } from 'zod';
import {
  getTodayDhakaDateString,
  isPastDhakaDate,
  isValidCalendarDate,
} from '../../utils/date.js';
import { escapeRegex } from '../../utils/pagination.js';
import { bookingService } from '../bookings/booking.service.js';
import { searchService } from '../search/search.service.js';
import { StationModel } from '../stations/station.model.js';
import { stationService } from '../stations/station.service.js';
import { ticketService } from '../tickets/ticket.service.js';
import { trainService } from '../trains/train.service.js';
import type { AiToolExecutionContext } from './ai.types.js';

export const AI_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'search_trains',
    description:
      'Search active trains between two Bangladesh railway stations for a future YYYY-MM-DD journey date.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        originStation: {
          type: Type.STRING,
          description: 'Origin station name or code (e.g., Dhaka or DA)',
        },
        destinationStation: {
          type: Type.STRING,
          description: 'Destination station name or code (e.g., Chattogram or CG)',
        },
        journeyDate: {
          type: Type.STRING,
          description:
            'Optional journey date in YYYY-MM-DD format (Asia/Dhaka). Defaults to today if not specified.',
        },
        passengerCount: {
          type: Type.INTEGER,
          description: 'Number of passengers (1 to 4)',
        },
      },
      required: ['originStation', 'destinationStation'],
    },
  },
  {
    name: 'get_station_information',
    description:
      'Look up active railway stations by English/Bangla name, code, division, or district.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Station name, Bangla name, code, or city',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_train_information',
    description:
      'Look up active trains by train name or train number, including classes, operating days, and data source status.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Train name or train number',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_booking_status',
    description:
      'Retrieve bookings belonging to the currently authenticated user. Requires user login.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        bookingReference: {
          type: Type.STRING,
          description: 'Optional booking reference to filter by (e.g., RB-...)',
        },
      },
    },
  },
  {
    name: 'get_my_tickets',
    description:
      'Retrieve digital tickets belonging to the currently authenticated user. Requires user login.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        ticketStatus: {
          type: Type.STRING,
          description: 'Optional status: ISSUED, CANCELLED, REFUND_PENDING, or REFUNDED',
        },
      },
    },
  },
  {
    name: 'get_ticket_information',
    description:
      'Verify a digital ticket publicly by ticket reference without exposing passenger personal details.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        ticketReference: {
          type: Type.STRING,
          description: 'Ticket reference (e.g., TKT-...)',
        },
      },
      required: ['ticketReference'],
    },
  },
];

const searchTrainsArgsSchema = z.object({
  originStation: z.string().trim().min(1).max(100),
  destinationStation: z.string().trim().min(1).max(100),
  journeyDate: z
    .string()
    .trim()
    .optional()
    .transform((d) => (d && d.length > 0 ? d : getTodayDhakaDateString()))
    .refine(isValidCalendarDate, 'Date must be YYYY-MM-DD')
    .refine((d) => !isPastDhakaDate(d), 'Journey date cannot be in the past'),
  passengerCount: z.coerce.number().int().min(1).max(4).optional().default(1),
});

const queryArgSchema = z.object({
  query: z.string().trim().min(1).max(100),
});

const bookingStatusArgsSchema = z.object({
  bookingReference: z.string().trim().max(40).optional(),
});

const myTicketsArgsSchema = z.object({
  ticketStatus: z
    .enum(['ISSUED', 'CANCELLED', 'REFUND_PENDING', 'REFUNDED'])
    .optional(),
});

const ticketInfoArgsSchema = z.object({
  ticketReference: z.string().trim().min(4).max(64),
});

const STATION_ALIAS_CODES: Record<string, string> = {
  dhk: 'DA',
  dhaka: 'DA',
  kamalapur: 'DA',
  ctg: 'CGP',
  chittagong: 'CGP',
  chattogram: 'CGP',
  cox: 'CXB',
  "cox's bazar": 'CXB',
  'coxs bazar': 'CXB',
  syl: 'SYL',
  sylhet: 'SYL',
  raj: 'RAJ',
  rajshahi: 'RAJ',
  khl: 'KHL',
  khulna: 'KHL',
  com: 'COM',
  cumilla: 'COM',
  comilla: 'COM',
};

async function resolveActiveStationId(term: string): Promise<string | null> {
  const trimmed = term.trim();
  const aliasCode = STATION_ALIAS_CODES[trimmed.toLowerCase()];
  const candidateCode = (aliasCode ?? trimmed).toUpperCase();
  const safe = new RegExp(escapeRegex(trimmed), 'i');
  const station = await StationModel.findOne({
    isActive: true,
    $or: [
      { code: candidateCode },
      { name: safe },
      { nameBn: safe },
    ],
  })
    .select('_id')
    .lean();
  return station ? String(station._id) : null;
}

export async function executeAiTool(
  name: string,
  rawArgs: Record<string, unknown>,
  context: AiToolExecutionContext
): Promise<Record<string, unknown>> {
  switch (name) {
    case 'search_trains': {
      const parsed = searchTrainsArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return {
          ok: false,
          error: parsed.error.issues[0]?.message ?? 'Invalid search parameters',
        };
      }

      const [fromId, toId] = await Promise.all([
        resolveActiveStationId(parsed.data.originStation),
        resolveActiveStationId(parsed.data.destinationStation),
      ]);

      if (!fromId || !toId) {
        return {
          ok: false,
          error:
            'Could not find one or both active stations in the RailBook BD database.',
        };
      }
      if (fromId === toId) {
        return {
          ok: false,
          error: 'Origin and destination stations cannot be the same.',
        };
      }

      const result = await searchService.searchTrains({
        from: fromId,
        to: toId,
        date: parsed.data.journeyDate,
        passengers: parsed.data.passengerCount,
        page: 1,
        limit: 5,
      });

      return {
        ok: true,
        total: result.pagination.total,
        trains: result.items.map((item) => ({
          trainName: item.train.name,
          trainNameBn: item.train.nameBn,
          trainNumber: item.train.trainNumber,
          departureTime: item.departureTime,
          arrivalTime: item.arrivalTime,
          journeyDurationMinutes: item.journeyDuration,
          coachClasses: item.train.coachClasses,
          dataSource: item.dataSource,
          fareStatus: item.fare ? 'VERIFIED' : 'UNAVAILABLE',
        })),
      };
    }

    case 'get_station_information': {
      const parsed = queryArgSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return { ok: false, error: 'Invalid station query' };
      }
      const res = await stationService.list({
        search: parsed.data.query,
        isActive: true,
        limit: 5,
      });
      return {
        ok: true,
        stations: res.items.map((s) => ({
          name: s.name,
          nameBn: s.nameBn,
          code: s.code,
          division: s.division,
          district: s.district,
          address: s.address,
        })),
      };
    }

    case 'get_train_information': {
      const parsed = queryArgSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return { ok: false, error: 'Invalid train query' };
      }
      const res = await trainService.list({
        search: parsed.data.query,
        isActive: true,
        limit: 5,
      });
      return {
        ok: true,
        trains: res.items.map((t) => ({
          name: t.name,
          nameBn: t.nameBn,
          trainNumber: t.trainNumber,
          trainType: t.trainType,
          coachClasses: t.coachClasses,
          operatingDays: t.operatingDays,
          dataSource: t.dataSource,
        })),
      };
    }

    case 'get_booking_status': {
      if (!context.userId) {
        return {
          ok: false,
          authenticated: false,
          error: 'Authentication required to view personal bookings.',
        };
      }
      const parsed = bookingStatusArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return { ok: false, error: 'Invalid booking status filter' };
      }
      const res = await bookingService.listMyBookings(context.userId, {
        page: 1,
        limit: 5,
      });
      const refFilter = parsed.data.bookingReference?.toUpperCase();
      const filtered = refFilter
        ? res.items.filter((b) => b.bookingReference === refFilter)
        : res.items;

      return {
        ok: true,
        bookings: filtered.map((b) => ({
          bookingReference: b.bookingReference,
          journeyDate: b.journeyDate,
          bookingStatus: b.bookingStatus,
          paymentStatus: b.paymentStatus,
          passengerCount: b.passengerCount,
          coachClass: b.coachClass,
          totalAmount: b.totalAmount,
          fareStatus: b.fareBreakdown?.fareStatus ?? 'UNAVAILABLE',
        })),
      };
    }

    case 'get_my_tickets': {
      if (!context.userId) {
        return {
          ok: false,
          authenticated: false,
          error: 'Authentication required to view your digital tickets.',
        };
      }
      const parsed = myTicketsArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return { ok: false, error: 'Invalid ticket status filter' };
      }
      const res = await ticketService.listMyTickets(context.userId, {
        page: 1,
        limit: 5,
        ticketStatus: parsed.data.ticketStatus,
      });
      return {
        ok: true,
        tickets: res.tickets.map((t) => ({
          ticketReference: t.ticketReference,
          ticketStatus: t.ticketStatus,
          issuedAt: t.issuedAt,
          bookingReference: t.booking?.bookingReference ?? null,
          journeyDate: t.booking?.journeyDate ?? null,
          trainName: t.booking?.train?.name ?? null,
        })),
      };
    }

    case 'get_ticket_information': {
      const parsed = ticketInfoArgsSchema.safeParse(rawArgs);
      if (!parsed.success) {
        return { ok: false, error: 'Invalid ticket reference' };
      }
      const result = await ticketService.verifyTicketPublic(
        parsed.data.ticketReference
      );
      return { ok: true, verification: result };
    }

    default:
      return { ok: false, error: `Unknown tool: ${name}` };
  }
}
