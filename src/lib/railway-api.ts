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

async function fetchApi<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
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
