import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { fareService } from './fare.service.js';

export const fareController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const result = await fareService.list(req.query);
    res
      .status(200)
      .json(new ApiResponse('Fares retrieved successfully', result));
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const fare = await fareService.getById(String(req.params.id));
    res.status(200).json(new ApiResponse('Fare retrieved successfully', fare));
  }),

  createDraft: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) throw new ApiError(401, 'Authentication required');
    const fare = await fareService.createDraft(
      req.body,
      req.user.id,
      req.user.email
    );
    res
      .status(201)
      .json(new ApiResponse('Draft fare created successfully', fare));
  }),

  updateDraft: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) throw new ApiError(401, 'Authentication required');
    const fare = await fareService.updateDraft(
      String(req.params.id),
      req.body,
      req.user.id,
      req.user.email
    );
    res
      .status(200)
      .json(new ApiResponse('Draft fare updated successfully', fare));
  }),

  createNewVersion: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) throw new ApiError(401, 'Authentication required');
    const fare = await fareService.createNewVersion(
      String(req.params.id),
      req.body,
      req.user.id,
      req.user.email
    );
    res
      .status(201)
      .json(new ApiResponse('New fare draft version created', fare));
  }),

  submitForReview: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) throw new ApiError(401, 'Authentication required');
    const fare = await fareService.submitForReview(
      String(req.params.id),
      req.user.id,
      req.user.email
    );
    res
      .status(200)
      .json(new ApiResponse('Fare submitted for review', fare));
  }),

  approve: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) throw new ApiError(401, 'Authentication required');
    const fare = await fareService.approve(
      String(req.params.id),
      req.user.id,
      req.user.email
    );
    res.status(200).json(new ApiResponse('Fare approved and verified', fare));
  }),

  reject: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) throw new ApiError(401, 'Authentication required');
    const fare = await fareService.reject(
      String(req.params.id),
      req.body.reason,
      req.user.id,
      req.user.email
    );
    res.status(200).json(new ApiResponse('Fare rejected', fare));
  }),

  expire: asyncHandler(async (req: Request, res: Response) => {
    if (!req.user?.id) throw new ApiError(401, 'Authentication required');
    const fare = await fareService.expire(
      String(req.params.id),
      req.user.id,
      req.user.email
    );
    res.status(200).json(new ApiResponse('Fare marked as expired', fare));
  }),
};
