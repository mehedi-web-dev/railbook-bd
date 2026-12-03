import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ticketService } from './ticket.service.js';

export const ticketController = {
  listMyTickets: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const result = await ticketService.listMyTickets(req.user.id, req.query);
    res
      .status(200)
      .json(new ApiResponse('Tickets retrieved successfully', result));
  }),

  getMyTicket: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const isAdmin = req.user.role === 'admin';
    const ticket = await ticketService.getMyTicket(
      String(req.params.ticketReference),
      req.user.id,
      isAdmin
    );
    res
      .status(200)
      .json(new ApiResponse('Ticket retrieved successfully', ticket));
  }),

  downloadTicketPdf: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) {
      throw new ApiError(401, 'Authentication required');
    }
    const isAdmin = req.user.role === 'admin';
    const { buffer, filename } = await ticketService.getTicketPdf(
      String(req.params.ticketReference),
      req.user.id,
      isAdmin
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${filename}"`
    );
    res.setHeader('Content-Length', String(buffer.length));
    res.status(200).send(buffer);
  }),

  verifyPublic: asyncHandler(async (req: Request, res: Response) => {
    const token =
      typeof req.query.token === 'string' ? req.query.token : undefined;
    const verification = await ticketService.verifyTicketPublic(
      String(req.params.ticketReference),
      token
    );
    res
      .status(200)
      .json(new ApiResponse('Ticket verification completed', verification));
  }),

  adminListTickets: asyncHandler(async (req: Request, res: Response) => {
    const result = await ticketService.adminListTickets(req.query);
    res
      .status(200)
      .json(new ApiResponse('Admin tickets retrieved successfully', result));
  }),
};
