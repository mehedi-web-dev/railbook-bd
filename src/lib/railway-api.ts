const rawBaseUrl =
  process.env.NEXT_PUBLIC_SERVER_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000";

const API_BASE_URL = rawBaseUrl.trim().replace(/\/+$/, "");

export interface BackendStation {
  _id: string;
  name: string;
  nameBn: string;
  code: string;
  division: string;
  district: string;
  address: string;
  isActive: boolean;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface SearchTrainItem {
  scheduleId: string;
  train: {
    _id: string;
    name: string;
    nameBn: string;
    trainNumber: string;
    trainType: string;
    coachClasses: string[];
    operatingDays: string[];
    dataSource: "official_verified" | "demo";
    lastVerifiedAt: string | null;
  };
  route: {
    _id: string;
    routeCode: string;
    distance: number;
    estimatedDuration: number;
  } | null;
  originStation: {
    _id: string;
    name: string;
    nameBn: string;
    code: string;
  };
  destinationStation: {
    _id: string;
    name: string;
    nameBn: string;
    code: string;
  };
  departureTime: string;
  arrivalTime: string;
  journeyDuration: number;
  isOvernight: boolean;
  operatingDays: string[];
  dataSource: "official_verified" | "demo";
  lastVerifiedAt: string | null;
  scheduleVerified: boolean;
  fare: number | null;
  fareStatus: "UNAVAILABLE" | "VERIFIED";
  availabilityStatus: "CONFIRM_DURING_BOOKING";
  coachSummary: {
    coachCount: number;
    totalSeats: number;
  };
}

export interface SearchTrainsResponse {
  items: SearchTrainItem[];
  pagination: PaginationMeta;
  searchMeta: {
    from: { _id: string; name: string; nameBn: string; code: string };
    to: { _id: string; name: string; nameBn: string; code: string };
    date: string;
    operatingDay: string;
    timezone: string;
    passengers: number;
  };
}

export interface BackendCoach {
  _id: string;
  train: string;
  coachCode: string;
  coachClass: string;
  totalSeats: number;
  seatLayout: {
    rows: number;
    columns: number;
    aisleAfterColumn?: number;
  };
  isActive: boolean;
}

export interface BackendSeat {
  _id: string;
  coach: string;
  train: string;
  seatNumber: string;
  seatType: string;
  seatPosition: string;
  isActive: boolean;
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
}

async function fetchApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const json = (await res.json()) as ApiEnvelope<T> & {
    errors?: { field?: string; message?: string }[];
  };

  if (!res.ok || !json.success) {
    const detail = json.errors?.[0]?.message;
    throw new Error(detail || json.message || "Request failed");
  }
  return json.data;
}

export async function fetchActiveStations(
  limit = 50
): Promise<BackendStation[]> {
  const data = await fetchApi<{
    items: BackendStation[];
    pagination: PaginationMeta;
  }>(`/api/v1/stations?isActive=true&limit=${limit}&sortBy=name&sortOrder=asc`);
  return data.items;
}

export async function searchStationsApi(q: string): Promise<BackendStation[]> {
  return fetchApi<BackendStation[]>(
    `/api/v1/stations/search?q=${encodeURIComponent(q)}&limit=15`
  );
}

export interface SearchTrainsQueryParams {
  from: string;
  to: string;
  date: string;
  passengers?: number;
  trainType?: string;
  coachClass?: string;
  page?: number;
  limit?: number;
  sortBy?: "departureTime" | "arrivalTime" | "journeyDuration";
  sortOrder?: "asc" | "desc";
}

export async function searchTrainsApi(
  params: SearchTrainsQueryParams
): Promise<SearchTrainsResponse> {
  const qs = new URLSearchParams({
    from: params.from,
    to: params.to,
    date: params.date,
    passengers: String(params.passengers ?? 1),
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 10),
    sortBy: params.sortBy ?? "departureTime",
    sortOrder: params.sortOrder ?? "asc",
  });
  if (params.trainType) qs.set("trainType", params.trainType);
  if (params.coachClass) qs.set("coachClass", params.coachClass);

  return fetchApi<SearchTrainsResponse>(`/api/v1/search/trains?${qs.toString()}`);
}

export async function fetchCoachesByTrainApi(
  trainId: string
): Promise<BackendCoach[]> {
  const data = await fetchApi<{
    items: BackendCoach[];
    pagination: PaginationMeta;
  }>(`/api/v1/coaches/train/${encodeURIComponent(trainId)}?limit=50`);
  return data.items;
}

export async function fetchSeatsByCoachApi(
  coachId: string
): Promise<BackendSeat[]> {
  const data = await fetchApi<{
    items: BackendSeat[];
    pagination: PaginationMeta;
  }>(`/api/v1/seats/coach/${encodeURIComponent(coachId)}?limit=100`);
  return data.items;
}

export interface ScheduleDetail {
  _id: string;
  train: {
    _id: string;
    name: string;
    nameBn: string;
    trainNumber: string;
    trainType: string;
    coachClasses: string[];
  };
  route: {
    _id: string;
    routeCode: string;
    distance: number;
    estimatedDuration: number;
  };
  departureStation: { _id: string; name: string; nameBn: string; code: string };
  arrivalStation: { _id: string; name: string; nameBn: string; code: string };
  departureTime: string;
  arrivalTime: string;
  journeyDuration: number;
}

export interface SeatWithAvailability {
  _id: string;
  seatNumber: string;
  seatType: string;
  seatPosition: string;
  status: "AVAILABLE" | "HELD" | "BOOKED";
  expiresAt: string | null;
}

export interface SeatAvailabilityResponse {
  scheduleId: string;
  journeyDate: string;
  coach: BackendCoach;
  seats: SeatWithAvailability[];
}

export interface BookingPassengerPayload {
  fullName: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  idType: "NID" | "BirthCertificate" | "Passport";
  idNumber: string;
  phone?: string;
  seatId: string;
}

export interface BackendBooking {
  _id: string;
  bookingReference: string;
  userId: string;
  train: { _id: string; name: string; nameBn: string; trainNumber: string };
  coach: { _id: string; coachCode: string; coachClass: string };
  departureStation: { _id: string; name: string; nameBn: string; code: string };
  arrivalStation: { _id: string; name: string; nameBn: string; code: string };
  journeyDate: string;
  passengerCount: number;
  coachClass: string;
  passengers: (BookingPassengerPayload & { seatNumber: string })[];
  fareBreakdown: {
    baseFare: number | null;
    vat: number | null;
    serviceCharge: number | null;
    fareStatus: "UNAVAILABLE" | "VERIFIED";
  };
  totalAmount: number | null;
  bookingStatus:
    | "PENDING_PAYMENT"
    | "CONFIRMED"
    | "EXPIRED"
    | "CANCELLED"
    | "FAILED";
  paymentStatus: "UNPAID" | "PAID" | "FAILED" | "REFUNDED";
  expiresAt: string;
  createdAt: string;
}

export async function fetchScheduleByIdApi(
  scheduleId: string
): Promise<ScheduleDetail> {
  return fetchApi<ScheduleDetail>(
    `/api/v1/schedules/${encodeURIComponent(scheduleId)}`
  );
}

export async function fetchSeatAvailabilityApi(
  scheduleId: string,
  journeyDate: string,
  coachId: string
): Promise<SeatAvailabilityResponse> {
  const qs = new URLSearchParams({ scheduleId, journeyDate, coachId });
  return fetchApi<SeatAvailabilityResponse>(
    `/api/v1/bookings/seat-availability?${qs.toString()}`
  );
}

export async function createBookingApi(payload: {
  scheduleId: string;
  coachId: string;
  journeyDate: string;
  selectedSeats: string[];
  passengers: BookingPassengerPayload[];
}): Promise<BackendBooking> {
  return fetchApi<BackendBooking>("/api/v1/bookings", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchMyBookingsApi(): Promise<{
  items: BackendBooking[];
  pagination: PaginationMeta;
}> {
  return fetchApi<{ items: BackendBooking[]; pagination: PaginationMeta }>(
    "/api/v1/bookings/my?limit=20"
  );
}

export async function cancelBookingApi(
  bookingId: string
): Promise<BackendBooking> {
  return fetchApi<BackendBooking>(
    `/api/v1/bookings/${encodeURIComponent(bookingId)}/cancel`,
    { method: "POST" }
  );
}

export interface InitiatePaymentResponse {
  transactionId: string;
  bookingReference: string;
  checkoutUrl?: string;
  amount: number;
  currency: "BDT";
  paymentStatus: string;
}

export interface PaymentTransactionItem {
  _id: string;
  transactionId: string;
  booking: {
    _id: string;
    bookingReference: string;
    bookingStatus: string;
    paymentStatus?: string;
    reconciliationStatus?: string;
    journeyDate: string;
  } | null;
  gateway: "SSLCOMMERZ";
  amount: number;
  currency: "BDT";
  paymentMethod: string | null;
  paymentStatus:
    | "INITIATED"
    | "PENDING"
    | "PAID"
    | "FAILED"
    | "CANCELLED"
    | "REFUND_REQUIRED";
  validationStatus: "UNVALIDATED" | "VALIDATED" | "VALIDATION_FAILED";
  latePayment: boolean;
  initiatedAt: string;
  completedAt: string | null;
  failedAt: string | null;
  failureReason?: string | null;
  createdAt: string;
}

export async function initiatePaymentApi(
  bookingId: string,
  idempotencyKey?: string
): Promise<InitiatePaymentResponse> {
  return fetchApi<InitiatePaymentResponse>("/api/v1/payments/initiate", {
    method: "POST",
    body: JSON.stringify({
      bookingId,
      ...(idempotencyKey ? { idempotencyKey } : {}),
    }),
  });
}

export async function fetchMyPaymentsApi(): Promise<{
  items: PaymentTransactionItem[];
  pagination: PaginationMeta;
}> {
  return fetchApi<{
    items: PaymentTransactionItem[];
    pagination: PaginationMeta;
  }>("/api/v1/payments/my?limit=20");
}

export async function fetchPaymentStatusApi(
  transactionId: string
): Promise<PaymentTransactionItem> {
  return fetchApi<PaymentTransactionItem>(
    `/api/v1/payments/status/${encodeURIComponent(transactionId)}`
  );
}

export type TicketStatus =
  | "ISSUED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED";

export interface DigitalTicketItem {
  id: string;
  ticketReference: string;
  ticketStatus: TicketStatus;
  issuedAt: string;
  issuedBy: string;
  userId: string;
  verificationUrl: string;
  booking: {
    id: string;
    bookingReference: string;
    journeyDate: string;
    bookingStatus: string;
    paymentStatus: string;
    passengerCount: number;
    passengers: { fullName: string; seatNumber: string }[];
    coachClass: string;
    totalAmount: number | null;
    train: { name: string; trainNumber: string } | null;
    originStation: { name: string; code: string } | null;
    destinationStation: { name: string; code: string } | null;
    departureTime: string | null;
    coachName: string;
  } | null;
  payment: {
    transactionId: string;
    amount: number | null;
    currency: string;
    paymentStatus: string;
    validationStatus: string;
    completedAt: string | null;
  } | null;
}

export interface PublicTicketVerificationResponse {
  found: boolean;
  valid: boolean;
  ticketReference: string;
  ticketStatus: TicketStatus | "INVALID";
  bookingStatus: string;
  journeyDate?: string | null;
  departureTime?: string | null;
  train?: { name: string; trainNumber: string } | null;
  originStation?: { name: string; code: string } | null;
  destinationStation?: { name: string; code: string } | null;
  issuedAt?: string;
  message?: string;
  disclaimer: string;
}

export async function fetchMyTicketsApi(): Promise<{
  tickets: DigitalTicketItem[];
  pagination: PaginationMeta;
}> {
  return fetchApi<{
    tickets: DigitalTicketItem[];
    pagination: PaginationMeta;
  }>("/api/v1/tickets/my?limit=20");
}

export async function fetchTicketByRefApi(
  ticketReference: string
): Promise<DigitalTicketItem> {
  return fetchApi<DigitalTicketItem>(
    `/api/v1/tickets/${encodeURIComponent(ticketReference)}`
  );
}

export function getTicketPdfUrl(ticketReference: string): string {
  return `${API_BASE_URL}/api/v1/tickets/${encodeURIComponent(ticketReference)}/pdf`;
}

export async function verifyTicketPublicApi(
  ticketReference: string,
  token?: string
): Promise<PublicTicketVerificationResponse> {
  const qs = token ? `?token=${encodeURIComponent(token)}` : "";
  return fetchApi<PublicTicketVerificationResponse>(
    `/api/v1/tickets/verify/${encodeURIComponent(ticketReference)}${qs}`
  );
}

export interface AiChatHistoryItem {
  role: "user" | "model";
  text: string;
}

export interface AiChatResponse {
  reply: string;
  model: string;
  toolsUsed: string[];
  disclaimer: string;
}

export async function sendAiChatApi(params: {
  message: string;
  history: AiChatHistoryItem[];
  language?: "en" | "bn";
}): Promise<AiChatResponse> {
  return fetchApi<AiChatResponse>("/api/v1/ai/chat", {
    method: "POST",
    body: JSON.stringify(params),
  });
}
