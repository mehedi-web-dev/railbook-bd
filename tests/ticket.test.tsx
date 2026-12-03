import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import PublicTicketVerifyPage from "@/app/ticket/verify/[ticketReference]/page";
import AdminTicketsPage from "@/app/admin/tickets/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/admin/tickets",
  useParams: () => ({ ticketReference: "TKT-ABCD-123456" }),
  useSearchParams: () => new URLSearchParams("token=testtoken12345678"),
}));

let mockSessionState: {
  data: {
    user: {
      id: string;
      name: string;
      email: string;
      role?: string;
    };
  } | null;
  isPending: boolean;
} = {
  data: {
    user: {
      id: "user-1",
      name: "Tariq Ahmed",
      email: "tariq@example.com",
      role: "user",
    },
  },
  isPending: false,
};

vi.mock("@/lib/auth-client", () => ({
  useSession: () => mockSessionState,
  signOut: vi.fn(),
}));

const mockFetchMyBookingsApi = vi.fn();
const mockFetchMyPaymentsApi = vi.fn();
const mockFetchMyTicketsApi = vi.fn();
const mockVerifyTicketPublicApi = vi.fn();
const mockAdminListTicketsApi = vi.fn();
const mockVerifyAdminAccessApi = vi.fn();

vi.mock("@/lib/railway-api", () => ({
  fetchMyBookingsApi: (...args: unknown[]) => mockFetchMyBookingsApi(...args),
  fetchMyPaymentsApi: (...args: unknown[]) => mockFetchMyPaymentsApi(...args),
  fetchMyTicketsApi: (...args: unknown[]) => mockFetchMyTicketsApi(...args),
  verifyTicketPublicApi: (...args: unknown[]) =>
    mockVerifyTicketPublicApi(...args),
  getTicketPdfUrl: (ref: string) =>
    `http://localhost:5000/api/v1/tickets/${ref}/pdf`,
  cancelBookingApi: vi.fn(),
  initiatePaymentApi: vi.fn(),
}));

vi.mock("@/lib/admin-api", () => ({
  verifyAdminAccessApi: (...args: unknown[]) =>
    mockVerifyAdminAccessApi(...args),
  adminListTicketsApi: (...args: unknown[]) =>
    mockAdminListTicketsApi(...args),
}));

function renderWithLang(ui: React.ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

describe("RailBook BD — Phase 10 Frontend Tickets & Verification Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSessionState = {
      data: {
        user: {
          id: "user-1",
          name: "Tariq Ahmed",
          email: "tariq@example.com",
          role: "user",
        },
      },
      isPending: false,
    };
    mockFetchMyBookingsApi.mockResolvedValue({ items: [], pagination: {} });
    mockFetchMyPaymentsApi.mockResolvedValue({ items: [], pagination: {} });
  });

  it("1. renders My Digital Tickets with PDF download link in Dashboard", async () => {
    mockFetchMyTicketsApi.mockResolvedValue({
      tickets: [
        {
          id: "tkt-1",
          ticketReference: "TKT-ABCD-123456",
          ticketStatus: "ISSUED",
          issuedAt: "2026-12-03T10:00:00Z",
          issuedBy: "SYSTEM",
          userId: "user-1",
          verificationUrl:
            "http://localhost:3000/ticket/verify/TKT-ABCD-123456",
          booking: {
            id: "bk-1",
            bookingReference: "RB-1234-ABCDEF",
            journeyDate: "2026-12-10",
            bookingStatus: "CONFIRMED",
            paymentStatus: "PAID",
            passengerCount: 1,
            passengers: [{ fullName: "Tariq Ahmed", seatNumber: "KA-1" }],
            coachClass: "SNIGDHA",
            totalAmount: 650,
            train: { name: "Suborno Express", trainNumber: "702" },
            originStation: { name: "Dhaka", code: "DA" },
            destinationStation: { name: "Chattogram", code: "CG" },
            departureTime: "16:30",
            coachName: "KA",
          },
          payment: null,
        },
      ],
      pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
    });

    renderWithLang(<DashboardClient />);

    await waitFor(() => {
      expect(screen.getByText("TKT-ABCD-123456")).toBeInTheDocument();
      expect(screen.getByText("Download PDF")).toBeInTheDocument();
    });
  });

  it("2. renders public verification page with Valid status and required disclaimer without PII", async () => {
    mockVerifyTicketPublicApi.mockResolvedValue({
      found: true,
      valid: true,
      ticketReference: "TKT-ABCD-123456",
      ticketStatus: "ISSUED",
      bookingStatus: "CONFIRMED",
      journeyDate: "2026-12-10",
      departureTime: "16:30",
      train: { name: "Suborno Express", trainNumber: "702" },
      originStation: { name: "Dhaka", code: "DA" },
      destinationStation: { name: "Chattogram", code: "CG" },
      disclaimer:
        "RailBook BD booking verification. This is not an official Bangladesh Railway verification unless an authorized railway integration is established.",
    });

    renderWithLang(<PublicTicketVerifyPage />);

    await waitFor(() => {
      expect(screen.getByText("Valid Confirmed Ticket")).toBeInTheDocument();
      expect(
        screen.getByText(/This is not an official Bangladesh Railway verification/i)
      ).toBeInTheDocument();
    });
  });

  it("3. renders Admin Tickets management list for authorized admin", async () => {
    mockSessionState = {
      data: {
        user: {
          id: "admin-1",
          name: "Admin User",
          email: "admin@railbook.bd",
          role: "admin",
        },
      },
      isPending: false,
    };
    mockVerifyAdminAccessApi.mockResolvedValue({
      userId: "admin-1",
      role: "admin",
    });
    mockAdminListTicketsApi.mockResolvedValue({
      tickets: [
        {
          id: "tkt-1",
          ticketReference: "TKT-ABCD-123456",
          ticketStatus: "ISSUED",
          issuedAt: "2026-12-03T10:00:00Z",
          issuedBy: "SYSTEM",
          userId: "user-1",
          verificationUrl: "",
          booking: {
            id: "bk-1",
            bookingReference: "RB-1234-ABCDEF",
            journeyDate: "2026-12-10",
            bookingStatus: "CONFIRMED",
            paymentStatus: "PAID",
            passengerCount: 1,
            passengers: [{ fullName: "Tariq Ahmed", seatNumber: "KA-1" }],
            coachClass: "SNIGDHA",
            totalAmount: 650,
            train: { name: "Suborno Express", trainNumber: "702" },
            originStation: { name: "Dhaka", code: "DA" },
            destinationStation: { name: "Chattogram", code: "CG" },
            departureTime: "16:30",
            coachName: "KA",
          },
          payment: null,
        },
      ],
      pagination: { total: 1, page: 1, limit: 30, totalPages: 1 },
    });

    renderWithLang(<AdminTicketsPage />);

    await waitFor(() => {
      expect(screen.getByText("TKT-ABCD-123456")).toBeInTheDocument();
      expect(screen.getByText("RB-1234-ABCDEF")).toBeInTheDocument();
    });
  });
});
