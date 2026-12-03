import { Router } from 'express';
import { authenticate, authorizeAdmin } from '../../middlewares/auth.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import { ticketController } from '../tickets/ticket.controller.js';
import { adminListTicketsSchema } from '../tickets/ticket.validation.js';
import { adminController } from './admin.controller.js';
import { adminDataImportSchema } from './admin.import.js';
import {
  adminAuditLogsQuerySchema,
  adminBookingsQuerySchema,
  adminPaymentsQuerySchema,
  adminUsersQuerySchema,
  reconcilePaymentSchema,
} from './admin.validation.js';

const router = Router();

// Every admin route requires server-side Better Auth session + admin role
router.use(authenticate, authorizeAdmin);

router.get('/overview', adminController.getOverview);
router.get('/reports', adminController.getReports);
router.get(
  '/bookings',
  validate(adminBookingsQuerySchema),
  adminController.listBookings
);
router.get(
  '/tickets',
  validate(adminListTicketsSchema),
  ticketController.adminListTickets
);
router.get(
  '/payments',
  validate(adminPaymentsQuerySchema),
  adminController.listPayments
);
router.get('/payment-reconciliation', adminController.listReconciliationQueue);
router.post(
  '/payment-reconciliation/:transactionId',
  validate(reconcilePaymentSchema),
  adminController.recordReconciliation
);
router.get(
  '/users',
  validate(adminUsersQuerySchema),
  adminController.listUsers
);
router.get('/users/:userId', adminController.getUserDetails);
router.get(
  '/audit-logs',
  validate(adminAuditLogsQuerySchema),
  adminController.listAuditLogs
);
router.post(
  '/import/preview',
  validate(adminDataImportSchema),
  adminController.previewDataImport
);
router.post(
  '/import/apply',
  validate(adminDataImportSchema),
  adminController.applyDataImport
);

export default router;
