import type { DigitalTicketItem, PaginationMeta } from "@/lib/railway-api";

const rawBaseUrl =
  process.env.NEXT_PUBLIC_SERVER_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000";

const API_BASE_URL = rawBaseUrl.trim().replace(/\/+$/, "");

async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });

  const json = (await res.json()) as {
    success: boolean;
    message: string;
    data: T;
    errors?: { field?: string; message?: string }[];
  };

  if (!res.ok || !json.success) {
    const detail = json.errors?.[0]?.message;
    const err = new Error(detail || json.message || "Admin request failed");
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return json.data;
}

export async function verifyAdminAccessApi(): Promise<{
  userId: string;
  role: string;
}> {
  return adminFetch<{ userId: string; role: string }>(
    "/api/v1/auth/admin-check"
  );
}

export interface AdminOverviewData {
  totalUsers: number;
  totalStations: number;
  totalActiveTrains: number;
  totalRoutes: number;
  totalSchedules: number;
  totalBookings: number;
  confirmedBookings: number;
  pendingBookings: number;
  cancelledBookings: number;
  totalPayments: number;
  successfulPayments: number;
  failedPayments: number;
  refundRequiredPayments: number;
  verifiedRevenue: number;
  currency: string;
}

export async function fetchAdminOverviewApi(): Promise<AdminOverviewData> {
  return adminFetch<AdminOverviewData>("/api/v1/admin/overview");
}

export interface AdminReportsData {
  bookingStats: {
    confirmed: number;
    pendingPayment: number;
    cancelled: number;
    expired: number;
    failed: number;
  };
  paymentStats: {
    paid: { count: number; totalAmount: number };
    failed: { count: number; totalAmount: number };
    refundRequired: { count: number; totalAmount: number };
    cancelled: { count: number; totalAmount: number };
  };
  revenueStats: {
    confirmedRevenue: number;
    refundRequiredAmount: number;
    failedAmount: number;
    currency: string;
  };
  dailyTrends: { date: string; count: number }[];
  monthlyTrends: { month: string; count: number }[];
  trainPopularity: {
    _id: string;
    bookings: number;
    name?: string;
    trainNumber?: string;
  }[];
  routePopularity: {
    _id: string;
    bookings: number;
    routeCode?: string;
    distance?: number;
  }[];
}

export async function fetchAdminReportsApi(): Promise<AdminReportsData> {
  return adminFetch<AdminReportsData>("/api/v1/admin/reports");
}

export interface AdminListResponse<T> {
  items: T[];
  pagination: PaginationMeta;
}

// Stations
export interface AdminStation {
  _id: string;
  name: string;
  nameBn: string;
  code: string;
  division: string;
  district: string;
  address: string;
  coordinates?: { lat: number; lng: number };
  isActive: boolean;
}

export async function adminListStationsApi(params: {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}): Promise<AdminListResponse<AdminStation>> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.search ? { search: params.search } : {}),
    ...(params.isActive !== undefined
      ? { isActive: String(params.isActive) }
      : {}),
  });
  return adminFetch<AdminListResponse<AdminStation>>(
    `/api/v1/stations?${qs.toString()}`
  );
}

export async function adminCreateStationApi(
  payload: Omit<AdminStation, "_id">
): Promise<AdminStation> {
  return adminFetch<AdminStation>("/api/v1/stations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateStationApi(
  id: string,
  payload: Partial<Omit<AdminStation, "_id">>
): Promise<AdminStation> {
  return adminFetch<AdminStation>(
    `/api/v1/stations/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(payload) }
  );
}

export async function adminDeleteStationApi(id: string): Promise<void> {
  await adminFetch(`/api/v1/stations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// Trains
export interface AdminTrain {
  _id: string;
  name: string;
  nameBn: string;
  trainNumber: string;
  trainType: string;
  description?: string;
  coachClasses: string[];
  operatingDays: string[];
  isActive: boolean;
  dataSource: "official_verified" | "demo";
  lastVerifiedAt: string | null;
}

export async function adminListTrainsApi(params: {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}): Promise<AdminListResponse<AdminTrain>> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.search ? { search: params.search } : {}),
    ...(params.isActive !== undefined
      ? { isActive: String(params.isActive) }
      : {}),
  });
  return adminFetch<AdminListResponse<AdminTrain>>(
    `/api/v1/trains?${qs.toString()}`
  );
}

export async function adminCreateTrainApi(
  payload: Omit<AdminTrain, "_id">
): Promise<AdminTrain> {
  return adminFetch<AdminTrain>("/api/v1/trains", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateTrainApi(
  id: string,
  payload: Partial<Omit<AdminTrain, "_id">>
): Promise<AdminTrain> {
  return adminFetch<AdminTrain>(`/api/v1/trains/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// Routes
export interface AdminRoute {
  _id: string;
  train: { _id: string; name: string; trainNumber: string } | string;
  originStation: { _id: string; name: string; code: string } | string;
  destinationStation: { _id: string; name: string; code: string } | string;
  intermediateStations: {
    station: { _id: string; name: string; code: string } | string;
    sequence: number;
  }[];
  distance: number;
  estimatedDuration: number;
  routeCode: string;
  isActive: boolean;
}

export async function adminListRoutesApi(params: {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}): Promise<AdminListResponse<AdminRoute>> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.search ? { search: params.search } : {}),
    ...(params.isActive !== undefined
      ? { isActive: String(params.isActive) }
      : {}),
  });
  return adminFetch<AdminListResponse<AdminRoute>>(
    `/api/v1/routes?${qs.toString()}`
  );
}

export async function adminCreateRouteApi(payload: {
  train: string;
  originStation: string;
  destinationStation: string;
  intermediateStations?: { station: string; sequence: number }[];
  distance: number;
  estimatedDuration: number;
  routeCode: string;
  isActive: boolean;
}): Promise<AdminRoute> {
  return adminFetch<AdminRoute>("/api/v1/routes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateRouteApi(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminRoute> {
  return adminFetch<AdminRoute>(`/api/v1/routes/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// Schedules
export interface AdminSchedule {
  _id: string;
  train: { _id: string; name: string; trainNumber: string };
  route: { _id: string; routeCode: string };
  departureStation: { _id: string; name: string; code: string };
  arrivalStation: { _id: string; name: string; code: string };
  departureTime: string;
  arrivalTime: string;
  journeyDuration: number;
  operatingDays: string[];
  effectiveFrom: string;
  effectiveUntil: string | null;
  isActive: boolean;
  dataSource: "official_verified" | "demo";
  lastVerifiedAt: string | null;
}

export async function adminListSchedulesApi(params: {
  page?: number;
  limit?: number;
  isActive?: boolean;
}): Promise<AdminListResponse<AdminSchedule>> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.isActive !== undefined
      ? { isActive: String(params.isActive) }
      : {}),
  });
  return adminFetch<AdminListResponse<AdminSchedule>>(
    `/api/v1/schedules?${qs.toString()}`
  );
}

export async function adminCreateScheduleApi(
  payload: Record<string, unknown>
): Promise<AdminSchedule> {
  return adminFetch<AdminSchedule>("/api/v1/schedules", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateScheduleApi(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminSchedule> {
  return adminFetch<AdminSchedule>(
    `/api/v1/schedules/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(payload) }
  );
}

// Coaches & Seats
export interface AdminCoach {
  _id: string;
  train: string;
  coachCode: string;
  coachClass: string;
  totalSeats: number;
  seatLayout: { rows: number; columns: number; aisleAfterColumn?: number };
  isActive: boolean;
}

export async function adminListCoachesByTrainApi(
  trainId: string,
  isActive?: boolean
): Promise<AdminListResponse<AdminCoach>> {
  const qs = new URLSearchParams({
    limit: "50",
    ...(isActive !== undefined ? { isActive: String(isActive) } : {}),
  });
  return adminFetch<AdminListResponse<AdminCoach>>(
    `/api/v1/coaches/train/${encodeURIComponent(trainId)}?${qs.toString()}`
  );
}

export async function adminCreateCoachApi(
  payload: Omit<AdminCoach, "_id">
): Promise<AdminCoach> {
  return adminFetch<AdminCoach>("/api/v1/coaches", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateCoachApi(
  id: string,
  payload: Partial<Omit<AdminCoach, "_id" | "train">>
): Promise<AdminCoach> {
  return adminFetch<AdminCoach>(
    `/api/v1/coaches/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify(payload) }
  );
}

export interface AdminSeat {
  _id: string;
  coach: string;
  train: string;
  seatNumber: string;
  seatType: string;
  seatPosition: string;
  isActive: boolean;
}

export async function adminListSeatsByCoachApi(
  coachId: string,
  isActive?: boolean
): Promise<AdminListResponse<AdminSeat>> {
  const qs = new URLSearchParams({
    limit: "100",
    ...(isActive !== undefined ? { isActive: String(isActive) } : {}),
  });
  return adminFetch<AdminListResponse<AdminSeat>>(
    `/api/v1/seats/coach/${encodeURIComponent(coachId)}?${qs.toString()}`
  );
}

export async function adminBulkCreateSeatsApi(payload: {
  coach: string;
  seats: {
    seatNumber: string;
    seatType: string;
    seatPosition: string;
    isActive?: boolean;
  }[];
}): Promise<{ count: number }> {
  return adminFetch<{ count: number }>("/api/v1/seats/bulk", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateSeatApi(
  id: string,
  payload: Partial<Omit<AdminSeat, "_id" | "coach" | "train">>
): Promise<AdminSeat> {
  return adminFetch<AdminSeat>(`/api/v1/seats/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// Bookings, Payments, Reconciliation, Users, Audit Logs
export interface AdminBookingItem {
  _id: string;
  bookingReference: string;
  userId: string;
  train: { name: string; trainNumber: string } | null;
  coach: { coachCode: string; coachClass: string } | null;
  departureStation: { name: string; code: string } | null;
  arrivalStation: { name: string; code: string } | null;
  journeyDate: string;
  passengerCount: number;
  coachClass: string;
  bookingStatus: string;
  paymentStatus: string;
  reconciliationStatus?: string;
  totalAmount: number | null;
  passengers: { seatNumber: string }[];
  createdAt: string;
}

export async function adminListBookingsApi(params: {
  page?: number;
  limit?: number;
  search?: string;
  bookingStatus?: string;
  paymentStatus?: string;
  journeyDate?: string;
}): Promise<AdminListResponse<AdminBookingItem>> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.search ? { search: params.search } : {}),
    ...(params.bookingStatus ? { bookingStatus: params.bookingStatus } : {}),
    ...(params.paymentStatus ? { paymentStatus: params.paymentStatus } : {}),
    ...(params.journeyDate ? { journeyDate: params.journeyDate } : {}),
  });
  return adminFetch<AdminListResponse<AdminBookingItem>>(
    `/api/v1/admin/bookings?${qs.toString()}`
  );
}

export interface AdminPaymentItem {
  _id: string;
  transactionId: string;
  booking: {
    _id: string;
    bookingReference: string;
    bookingStatus: string;
    reconciliationStatus?: string;
    journeyDate: string;
  } | null;
  userId: string;
  gateway: string;
  amount: number;
  currency: string;
  paymentMethod: string | null;
  paymentStatus: string;
  validationStatus: string;
  latePayment: boolean;
  reconciliationDecision?: string;
  reconciliationNote?: string | null;
  reconciledAt?: string | null;
  originalSeatStatuses?: string[];
  createdAt: string;
}

export async function adminListPaymentsApi(params: {
  page?: number;
  limit?: number;
  search?: string;
  paymentStatus?: string;
}): Promise<AdminListResponse<AdminPaymentItem>> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.search ? { search: params.search } : {}),
    ...(params.paymentStatus ? { paymentStatus: params.paymentStatus } : {}),
  });
  return adminFetch<AdminListResponse<AdminPaymentItem>>(
    `/api/v1/admin/payments?${qs.toString()}`
  );
}

export async function adminListReconciliationApi(): Promise<
  AdminListResponse<AdminPaymentItem>
> {
  return adminFetch<AdminListResponse<AdminPaymentItem>>(
    "/api/v1/admin/payment-reconciliation?limit=50"
  );
}

export async function adminRecordReconciliationApi(
  transactionId: string,
  payload: {
    decision:
      | "MANUAL_REFUND_INITIATED"
      | "MANUAL_REFUND_COMPLETED"
      | "RESOLVED_NO_REFUND";
    note: string;
  }
): Promise<AdminPaymentItem> {
  return adminFetch<AdminPaymentItem>(
    `/api/v1/admin/payment-reconciliation/${encodeURIComponent(transactionId)}`,
    { method: "POST", body: JSON.stringify(payload) }
  );
}

export interface AdminUserItem {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role?: string;
  banned?: boolean;
  emailVerified?: boolean;
  phone?: string;
  preferredLanguage?: string;
  createdAt?: string;
}

export async function adminListUsersApi(params: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<AdminListResponse<AdminUserItem>> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.search ? { search: params.search } : {}),
  });
  return adminFetch<AdminListResponse<AdminUserItem>>(
    `/api/v1/admin/users?${qs.toString()}`
  );
}

export async function adminGetUserDetailsApi(userId: string): Promise<{
  user: AdminUserItem;
  bookings: AdminBookingItem[];
  payments: AdminPaymentItem[];
}> {
  return adminFetch(`/api/v1/admin/users/${encodeURIComponent(userId)}`);
}

export interface AdminAuditLogItem {
  _id: string;
  adminUserId: string;
  adminEmail?: string;
  action: string;
  targetEntity: string;
  targetId: string;
  previousState?: Record<string, unknown> | null;
  newState?: Record<string, unknown> | null;
  createdAt: string;
}

export async function adminListAuditLogsApi(params: {
  page?: number;
  limit?: number;
  targetEntity?: string;
}): Promise<AdminListResponse<AdminAuditLogItem>> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.targetEntity ? { targetEntity: params.targetEntity } : {}),
  });
  return adminFetch<AdminListResponse<AdminAuditLogItem>>(
    `/api/v1/admin/audit-logs?${qs.toString()}`
  );
}

export async function adminListTicketsApi(params: {
  page?: number;
  limit?: number;
  search?: string;
  ticketStatus?: string;
}): Promise<{
  tickets: DigitalTicketItem[];
  pagination: PaginationMeta;
}> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.search ? { search: params.search } : {}),
    ...(params.ticketStatus ? { ticketStatus: params.ticketStatus } : {}),
  });
  return adminFetch<{
    tickets: DigitalTicketItem[];
    pagination: PaginationMeta;
  }>(`/api/v1/admin/tickets?${qs.toString()}`);
}

export type FareVerificationStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "VERIFIED"
  | "REJECTED"
  | "EXPIRED";

export interface AdminFareItem {
  _id: string;
  originStation: { _id: string; name: string; nameBn: string; code: string };
  destinationStation: {
    _id: string;
    name: string;
    nameBn: string;
    code: string;
  };
  train?: {
    _id: string;
    name: string;
    nameBn: string;
    trainNumber: string;
  } | null;
  trainType?: string | null;
  coachClass: string;
  baseFare: number;
  vat: number;
  serviceCharge: number;
  totalFare: number;
  currency: "BDT";
  effectiveFrom: string;
  effectiveUntil: string | null;
  sourceDocumentTitle: string;
  sourceUrl: string;
  sourcePublicationDate: string | null;
  retrievedDate: string;
  verificationStatus: FareVerificationStatus;
  dataSource: "official_verified" | "demo";
  version: number;
  createdBy: string;
  submittedBy: string | null;
  reviewedBy: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  history: Array<{
    action: string;
    actorId: string;
    actorEmail?: string;
    note?: string;
    previousStatus?: FareVerificationStatus;
    newStatus: FareVerificationStatus;
    timestamp: string;
  }>;
  createdAt: string;
}

export async function adminListFaresApi(params: {
  page?: number;
  limit?: number;
  search?: string;
  verificationStatus?: string;
  coachClass?: string;
}): Promise<AdminListResponse<AdminFareItem>> {
  const qs = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 20),
    ...(params.search ? { search: params.search } : {}),
    ...(params.verificationStatus
      ? { verificationStatus: params.verificationStatus }
      : {}),
    ...(params.coachClass ? { coachClass: params.coachClass } : {}),
  });
  return adminFetch<AdminListResponse<AdminFareItem>>(
    `/api/v1/admin/fares?${qs.toString()}`
  );
}

export async function adminCreateFareApi(
  payload: Record<string, unknown>
): Promise<AdminFareItem> {
  return adminFetch<AdminFareItem>("/api/v1/admin/fares", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function adminUpdateDraftFareApi(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminFareItem> {
  return adminFetch<AdminFareItem>(`/api/v1/admin/fares/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function adminSubmitFareApi(id: string): Promise<AdminFareItem> {
  return adminFetch<AdminFareItem>(`/api/v1/admin/fares/${id}/submit`, {
    method: "POST",
  });
}

export async function adminApproveFareApi(id: string): Promise<AdminFareItem> {
  return adminFetch<AdminFareItem>(`/api/v1/admin/fares/${id}/approve`, {
    method: "POST",
  });
}

export async function adminRejectFareApi(
  id: string,
  reason: string
): Promise<AdminFareItem> {
  return adminFetch<AdminFareItem>(`/api/v1/admin/fares/${id}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function adminExpireFareApi(id: string): Promise<AdminFareItem> {
  return adminFetch<AdminFareItem>(`/api/v1/admin/fares/${id}/expire`, {
    method: "POST",
  });
}

export async function adminCreateFareVersionApi(
  id: string,
  payload: Record<string, unknown>
): Promise<AdminFareItem> {
  return adminFetch<AdminFareItem>(`/api/v1/admin/fares/${id}/new-version`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
