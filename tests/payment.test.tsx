import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";
import { PaymentResultClient } from "@/components/payment/PaymentResultClient";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

let mockSearchParams = new URLSearchParams("tranId=TXN-100");

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/payment/success",
  useSearchParams: () => mockSearchParams,
}));

vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({
    data: {
      user: { id: "u1", name: "Karim Ahmed", email: "karim@railbook.bd" },
      session: { id: "s1" },
    },
    isPending: false,
    refetch: vi.fn(),
  }),
  signOut: vi.fn(),
}));

const mockFetchPaymentStatusApi = vi.fn();
const mockFetchMyPaymentsApi = vi.fn();
const mockFetchMyBookingsApi = vi.fn();
const mockInitiatePaymentApi = vi.fn();

vi.mock("@/lib/railway-api", () => ({
  fetchPaymentStatusApi: (...args: unknown[]) =>
    mockFetchPaymentStatusApi(...args),
  fetchMyPaymentsApi: (...args: unknown[]) => mockFetchMyPaymentsApi(...args),
  fetchMyBookingsApi: (...args: unknown[]) => mockFetchMyBookingsApi(...args),
  fetchMyTicketsApi: async () => ({ tickets: [], pagination: {} }),
  getTicketPdfUrl: (ref: string) => `/api/v1/tickets/${ref}/pdf`,
  initiatePaymentApi: (...args: unknown[]) => mockInitiatePaymentApi(...args),
  cancelBookingApi: vi.fn(),
}));

function renderWithLanguage(ui: React.ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

describe("RailBook BD — Phase 08 Frontend Payment Flow & History Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams("tranId=TXN-100");
    mockFetchMyBookingsApi.mockResolvedValue({ items: [], pagination: {} });
    mockFetchMyPaymentsApi.mockResolvedValue({ items: [], pagination: {} });
  });

  it("1. verifies payment status from backend before showing Payment Verified", async () => {
    mockFetchPaymentStatusApi.mockResolvedValue({
      _id: "tx-1",
      transactionId: "TXN-100",
      amount: 695,
      currency: "BDT",
      paymentStatus: "PAID",
      validationStatus: "VALIDATED",
      latePayment: false,
      booking: {
        _id: "b1",
        bookingReference: "RB-100",
        bookingStatus: "CONFIRMED",
        journeyDate: "2027-06-15",
      },
    });

    renderWithLanguage(<PaymentResultClient variant="success" />);
    expect(await screen.findByText("Payment Verified")).toBeInTheDocument();
    expect(screen.getByText("TXN-100")).toBeInTheDocument();
    expect(screen.getByText("RB-100 (CONFIRMED)")).toBeInTheDocument();
  });

  it("2. displays late-payment reconciliation notice when hold expired before callback", async () => {
    mockFetchPaymentStatusApi.mockResolvedValue({
      _id: "tx-2",
      transactionId: "TXN-LATE",
      amount: 695,
      currency: "BDT",
      paymentStatus: "REFUND_REQUIRED",
      validationStatus: "VALIDATED",
      latePayment: true,
      booking: {
        _id: "b2",
        bookingReference: "RB-LATE",
        bookingStatus: "EXPIRED",
        journeyDate: "2027-06-15",
      },
    });

    renderWithLanguage(<PaymentResultClient variant="pending" />);
    expect(
      await screen.findByText(/manual refund\/reconciliation/i)
    ).toBeInTheDocument();
  });

  it("3. displays Payment Failed and Payment Cancelled states accurately", async () => {
    mockFetchPaymentStatusApi.mockResolvedValue({
      _id: "tx-3",
      transactionId: "TXN-FAIL",
      amount: 695,
      currency: "BDT",
      paymentStatus: "FAILED",
      validationStatus: "UNVALIDATED",
      latePayment: false,
      booking: null,
    });

    const { rerender } = renderWithLanguage(
      <PaymentResultClient variant="failed" />
    );
    expect(await screen.findByText("Payment Failed")).toBeInTheDocument();

    rerender(
      <LanguageProvider>
        <PaymentResultClient variant="cancelled" />
      </LanguageProvider>
    );
    expect(await screen.findByText("Payment Cancelled")).toBeInTheDocument();
  });

  it("4. renders user Payment History and blocks unverified fare payment on Dashboard", async () => {
    mockFetchMyBookingsApi.mockResolvedValue({
      items: [
        {
          _id: "b-1",
          bookingReference: "RB-DEMO-1",
          bookingStatus: "PENDING_PAYMENT",
          paymentStatus: "UNPAID",
          coachClass: "Snigdha",
          journeyDate: "2027-06-15",
          train: { _id: "t1", name: "Sonar Bangla", nameBn: "সোনার বাংলা", trainNumber: "787" },
          coach: { _id: "c1", coachCode: "KA", coachClass: "Snigdha" },
          departureStation: { _id: "s1", name: "Dhaka", nameBn: "ঢাকা", code: "DA" },
          arrivalStation: { _id: "s2", name: "Chattogram", nameBn: "চট্টগ্রাম", code: "CGP" },
          passengers: [{ seatNumber: "A1" }],
          totalAmount: null,
        },
      ],
      pagination: {},
    });

    mockFetchMyPaymentsApi.mockResolvedValue({
      items: [
        {
          _id: "tx-h1",
          transactionId: "TXN-HIST-1",
          booking: {
            _id: "b-old",
            bookingReference: "RB-OLD-1",
            bookingStatus: "CONFIRMED",
            journeyDate: "2027-05-01",
          },
          gateway: "SSLCOMMERZ",
          amount: 695,
          currency: "BDT",
          paymentMethod: "BKASH",
          paymentStatus: "PAID",
          validationStatus: "VALIDATED",
          latePayment: false,
          initiatedAt: "2027-05-01T00:00:00.000Z",
          completedAt: "2027-05-01T00:01:00.000Z",
          failedAt: null,
          createdAt: "2027-05-01T00:00:00.000Z",
        },
      ],
      pagination: {},
    });

    mockInitiatePaymentApi.mockRejectedValue(
      new Error("PAYMENT_BLOCKED: Verified fare configuration is unavailable.")
    );

    renderWithLanguage(<DashboardClient />);

    expect(await screen.findByText("TXN-HIST-1")).toBeInTheDocument();
    expect(screen.getByText("BKASH")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Proceed to Payment/i })
    );
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/PAYMENT_BLOCKED/i);
    });
  });
});
