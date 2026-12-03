import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";
import { BookingPageClient } from "@/components/booking/BookingPageClient";

let mockSearchParams = new URLSearchParams(
  "scheduleId=sch-1&date=2027-06-15&passengers=2"
);

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/book",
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

const mockFetchScheduleByIdApi = vi.fn();
const mockFetchCoachesByTrainApi = vi.fn();
const mockFetchSeatAvailabilityApi = vi.fn();
const mockCreateBookingApi = vi.fn();
const mockCancelBookingApi = vi.fn();

vi.mock("@/lib/railway-api", () => ({
  fetchScheduleByIdApi: (...args: unknown[]) =>
    mockFetchScheduleByIdApi(...args),
  fetchCoachesByTrainApi: (...args: unknown[]) =>
    mockFetchCoachesByTrainApi(...args),
  fetchSeatAvailabilityApi: (...args: unknown[]) =>
    mockFetchSeatAvailabilityApi(...args),
  createBookingApi: (...args: unknown[]) => mockCreateBookingApi(...args),
  cancelBookingApi: (...args: unknown[]) => mockCancelBookingApi(...args),
}));

function renderWithLanguage(ui: React.ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

describe("RailBook BD — Phase 07 Frontend Booking & Seat Selection Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams(
      "scheduleId=sch-1&date=2027-06-15&passengers=2"
    );
    mockFetchScheduleByIdApi.mockResolvedValue({
      _id: "sch-1",
      train: {
        _id: "tr-787",
        name: "Sonar Bangla Express",
        nameBn: "সোনার বাংলা এক্সপ্রেস",
        trainNumber: "787",
        trainType: "Intercity",
        coachClasses: ["Snigdha"],
      },
      route: { _id: "rt-1", routeCode: "DA-CGP-787", distance: 321, estimatedDuration: 295 },
      departureStation: { _id: "st-1", name: "Dhaka", nameBn: "ঢাকা", code: "DA" },
      arrivalStation: { _id: "st-2", name: "Chattogram", nameBn: "চট্টগ্রাম", code: "CGP" },
      departureTime: "07:00",
      arrivalTime: "11:55",
      journeyDuration: 295,
    });
    mockFetchCoachesByTrainApi.mockResolvedValue([
      {
        _id: "coach-1",
        train: "tr-787",
        coachCode: "KA",
        coachClass: "Snigdha",
        totalSeats: 4,
        seatLayout: { rows: 1, columns: 4 },
        isActive: true,
      },
    ]);
    mockFetchSeatAvailabilityApi.mockResolvedValue({
      scheduleId: "sch-1",
      journeyDate: "2027-06-15",
      coach: {
        _id: "coach-1",
        train: "tr-787",
        coachCode: "KA",
        coachClass: "Snigdha",
        totalSeats: 4,
        seatLayout: { rows: 1, columns: 4 },
        isActive: true,
      },
      seats: [
        { _id: "seat-1", seatNumber: "A1", seatType: "Window", seatPosition: "Window", status: "AVAILABLE", expiresAt: null },
        { _id: "seat-2", seatNumber: "A2", seatType: "Aisle", seatPosition: "Aisle", status: "HELD", expiresAt: null },
      ],
    });
  });

  it("1. renders seat map with available and held seats", async () => {
    renderWithLanguage(<BookingPageClient />);
    expect(await screen.findByText("A1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "A1" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "A2" })).toBeDisabled();
  });

  it("2. selects a seat, submits passenger details, and displays hold countdown", async () => {
    mockCreateBookingApi.mockResolvedValue({
      _id: "book-1",
      bookingReference: "RB-TEST-99",
      bookingStatus: "PENDING_PAYMENT",
      paymentStatus: "UNPAID",
      coach: { _id: "coach-1", coachCode: "KA", coachClass: "Snigdha" },
      passengers: [{ seatNumber: "A1", fullName: "Karim Ahmed" }],
      totalAmount: null,
      expiresAt: new Date(Date.now() + 600_000).toISOString(),
    });

    renderWithLanguage(<BookingPageClient />);
    const seatBtn = await screen.findByRole("button", { name: "A1" });
    fireEvent.click(seatBtn);

    expect(screen.getByText(/Passenger for Seat A1/i)).toBeInTheDocument();

    const inputs = screen.getAllByRole("textbox");
    // inputs[0] = Full Name (prefilled), inputs[1] = ID Number
    fireEvent.change(inputs[1], { target: { value: "1995123456789" } });

    fireEvent.click(
      screen.getByRole("button", { name: /Hold Seats & Prepare Booking/i })
    );

    expect(await screen.findByText("RB-TEST-99")).toBeInTheDocument();
    expect(screen.getByText(/Hold expires in/i)).toBeInTheDocument();
  });

  it("3. displays 409 conflict error and refreshes seat availability when seat is taken", async () => {
    mockCreateBookingApi.mockRejectedValue(
      new Error("One or more selected seats are already held or booked")
    );

    renderWithLanguage(<BookingPageClient />);
    const seatBtn = await screen.findByRole("button", { name: "A1" });
    fireEvent.click(seatBtn);

    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[1], { target: { value: "1995123456789" } });
    fireEvent.click(
      screen.getByRole("button", { name: /Hold Seats & Prepare Booking/i })
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /already held or booked/i
    );
    await waitFor(() => {
      expect(mockFetchSeatAvailabilityApi).toHaveBeenCalledTimes(2);
    });
  });
});
