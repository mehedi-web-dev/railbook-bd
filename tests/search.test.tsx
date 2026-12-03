import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";
import { StationAutocomplete } from "@/components/StationAutocomplete";
import { TrainSearchForm } from "@/components/TrainSearchForm";
import { HomePageClient } from "@/components/HomePageClient";
import { SearchResultsClient } from "@/components/search/SearchResultsClient";
import type { BackendStation, SearchTrainsResponse } from "@/lib/railway-api";

const mockPush = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/search",
  useSearchParams: () => mockSearchParams,
}));

vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({ data: null, isPending: false, refetch: vi.fn() }),
  signOut: vi.fn(),
}));

const mockFetchActiveStations = vi.fn();
const mockSearchTrainsApi = vi.fn();
const mockFetchCoachesByTrainApi = vi.fn();
const mockFetchSeatsByCoachApi = vi.fn();

vi.mock("@/lib/railway-api", () => ({
  fetchActiveStations: (...args: unknown[]) => mockFetchActiveStations(...args),
  searchTrainsApi: (...args: unknown[]) => mockSearchTrainsApi(...args),
  fetchCoachesByTrainApi: (...args: unknown[]) =>
    mockFetchCoachesByTrainApi(...args),
  fetchSeatsByCoachApi: (...args: unknown[]) =>
    mockFetchSeatsByCoachApi(...args),
}));

const SAMPLE_STATIONS: BackendStation[] = [
  {
    _id: "65f1a1a1a1a1a1a1a1a1a101",
    name: "Dhaka (Kamalapur)",
    nameBn: "ঢাকা (কমলাপুর)",
    code: "DA",
    division: "Dhaka",
    district: "Dhaka",
    address: "Kamalapur",
    isActive: true,
  },
  {
    _id: "65f1a1a1a1a1a1a1a1a1a102",
    name: "Chattogram",
    nameBn: "চট্টগ্রাম",
    code: "CGP",
    division: "Chattogram",
    district: "Chattogram",
    address: "Station Road",
    isActive: true,
  },
];

const SAMPLE_SEARCH_RESPONSE: SearchTrainsResponse = {
  items: [
    {
      scheduleId: "sch-1",
      train: {
        _id: "tr-787",
        name: "Sonar Bangla Express",
        nameBn: "সোনার বাংলা এক্সপ্রেস",
        trainNumber: "787",
        trainType: "Intercity",
        coachClasses: ["Snigdha", "S_Chair"],
        operatingDays: ["Saturday", "Sunday"],
        dataSource: "demo",
        lastVerifiedAt: null,
      },
      route: {
        _id: "rt-1",
        routeCode: "DA-CGP-787",
        distance: 321,
        estimatedDuration: 295,
      },
      originStation: {
        _id: SAMPLE_STATIONS[0]._id,
        name: SAMPLE_STATIONS[0].name,
        nameBn: SAMPLE_STATIONS[0].nameBn,
        code: "DA",
      },
      destinationStation: {
        _id: SAMPLE_STATIONS[1]._id,
        name: SAMPLE_STATIONS[1].name,
        nameBn: SAMPLE_STATIONS[1].nameBn,
        code: "CGP",
      },
      departureTime: "07:00",
      arrivalTime: "11:55",
      journeyDuration: 295,
      isOvernight: false,
      operatingDays: ["Saturday", "Sunday"],
      dataSource: "demo",
      lastVerifiedAt: null,
      scheduleVerified: false,
      fare: null,
      fareStatus: "UNAVAILABLE",
      availabilityStatus: "CONFIRM_DURING_BOOKING",
      coachSummary: { coachCount: 1, totalSeats: 8 },
    },
  ],
  pagination: {
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  },
  searchMeta: {
    from: {
      _id: SAMPLE_STATIONS[0]._id,
      name: SAMPLE_STATIONS[0].name,
      nameBn: SAMPLE_STATIONS[0].nameBn,
      code: "DA",
    },
    to: {
      _id: SAMPLE_STATIONS[1]._id,
      name: SAMPLE_STATIONS[1].name,
      nameBn: SAMPLE_STATIONS[1].nameBn,
      code: "CGP",
    },
    date: "2027-06-15",
    operatingDay: "Tuesday",
    timezone: "Asia/Dhaka",
    passengers: 2,
  },
};

function renderWithLanguage(ui: React.ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

describe("RailBook BD — Phase 06 Frontend Train Search Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
    mockFetchActiveStations.mockResolvedValue(SAMPLE_STATIONS);
    mockSearchTrainsApi.mockResolvedValue(SAMPLE_SEARCH_RESPONSE);
    mockFetchCoachesByTrainApi.mockResolvedValue([
      {
        _id: "coach-1",
        train: "tr-787",
        coachCode: "KA",
        coachClass: "Snigdha",
        totalSeats: 8,
        seatLayout: { rows: 2, columns: 4 },
        isActive: true,
      },
    ]);
    mockFetchSeatsByCoachApi.mockResolvedValue([
      {
        _id: "seat-1",
        coach: "coach-1",
        train: "tr-787",
        seatNumber: "A1",
        seatType: "Window",
        seatPosition: "Window",
        isActive: true,
      },
    ]);
  });

  // 1. Station list loading
  it("1. loads active stations from backend API on homepage mount", async () => {
    renderWithLanguage(<HomePageClient />);
    await waitFor(() => {
      expect(mockFetchActiveStations).toHaveBeenCalledTimes(1);
    });
    expect(
      screen.getByRole("combobox", { name: /From Station/i })
    ).toHaveValue("Dhaka (Kamalapur) (ঢাকা (কমলাপুর))");
  });

  // 2. Station autocomplete & 3. English/Bangla labels
  it("2, 3. filters stations in autocomplete and supports English/Bangla labels", () => {
    const onSelect = vi.fn();
    renderWithLanguage(
      <StationAutocomplete
        id="test-from"
        label="From Station"
        placeholder="Select station"
        stations={SAMPLE_STATIONS}
        selectedId=""
        onSelect={onSelect}
      />
    );

    const input = screen.getByRole("combobox", { name: /From Station/i });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "চট্টগ্রাম" } });

    expect(screen.getByText("Chattogram")).toBeInTheDocument();
    expect(screen.getByText("CGP")).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSelect).toHaveBeenCalledWith(SAMPLE_STATIONS[1]._id);
  });

  // 4. Same station validation
  it("4. prevents submitting when departure and destination stations are the same", async () => {
    const onSearch = vi.fn();
    renderWithLanguage(
      <TrainSearchForm
        stations={SAMPLE_STATIONS}
        fromId={SAMPLE_STATIONS[0]._id}
        toId={SAMPLE_STATIONS[0]._id}
        date="2027-06-15"
        passengers={1}
        onFromChange={vi.fn()}
        onToChange={vi.fn()}
        onDateChange={vi.fn()}
        onPassengersChange={vi.fn()}
        onSwap={vi.fn()}
        onSearch={onSearch}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /Search Trains/i }));
    expect(
      await screen.findByText(/cannot be the same/i)
    ).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });

  // 5. Search form submission & 6. Search URL generation
  it("5, 6. submits valid search form and navigates to /search with encoded query params", async () => {
    renderWithLanguage(<HomePageClient />);
    await waitFor(() => {
      expect(mockFetchActiveStations).toHaveBeenCalled();
    });

    fireEvent.change(screen.getByLabelText(/Journey Date/i), {
      target: { value: "2027-06-15" },
    });
    fireEvent.change(screen.getByLabelText(/Passengers/i), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Search Trains/i }));

    expect(mockPush).toHaveBeenCalledWith(
      `/search?from=${SAMPLE_STATIONS[0]._id}&to=${SAMPLE_STATIONS[1]._id}&date=2027-06-15&passengers=2`
    );
  });

  // 7. Search result rendering + inventory drawer
  it("7. renders search results with Demo Data badge, unavailable fare, and coach/seat inventory", async () => {
    mockSearchParams = new URLSearchParams(
      `from=${SAMPLE_STATIONS[0]._id}&to=${SAMPLE_STATIONS[1]._id}&date=2027-06-15&passengers=2`
    );

    renderWithLanguage(<SearchResultsClient />);

    expect(
      await screen.findByText("Sonar Bangla Express")
    ).toBeInTheDocument();
    expect(screen.getByText("#787")).toBeInTheDocument();
    expect(screen.getByText("Demo Data")).toBeInTheDocument();
    expect(screen.getByText("Unverified Schedule")).toBeInTheDocument();
    expect(screen.getByText("Fare information unavailable")).toBeInTheDocument();
    expect(
      screen.getByText("Seat availability will be confirmed during booking.")
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /View Coaches & Seat Inventory/i })
    );
    expect(await screen.findByText(/KA • Snigdha/i)).toBeInTheDocument();
    expect(await screen.findByText("A1")).toBeInTheDocument();
  });

  // 8. Loading state
  it("8. displays loading indicator while search API request is in flight", async () => {
    mockSearchParams = new URLSearchParams(
      `from=${SAMPLE_STATIONS[0]._id}&to=${SAMPLE_STATIONS[1]._id}&date=2027-06-15`
    );
    mockSearchTrainsApi.mockImplementation(
      () => new Promise(() => {}) // never resolves during check
    );

    renderWithLanguage(<SearchResultsClient />);
    expect(
      await screen.findByText(/Searching available train schedules/i)
    ).toBeInTheDocument();
  });

  // 9. Empty results
  it("9. displays empty results state when no matching trains are returned", async () => {
    mockSearchParams = new URLSearchParams(
      `from=${SAMPLE_STATIONS[0]._id}&to=${SAMPLE_STATIONS[1]._id}&date=2027-06-15`
    );
    mockSearchTrainsApi.mockResolvedValue({
      ...SAMPLE_SEARCH_RESPONSE,
      items: [],
      pagination: { ...SAMPLE_SEARCH_RESPONSE.pagination, total: 0 },
    });

    renderWithLanguage(<SearchResultsClient />);
    expect(
      await screen.findByText(/No Matching Schedules Found/i)
    ).toBeInTheDocument();
  });

  // 10. API error handling
  it("10. displays error alert with retry button when search API fails", async () => {
    mockSearchParams = new URLSearchParams(
      `from=${SAMPLE_STATIONS[0]._id}&to=${SAMPLE_STATIONS[1]._id}&date=2027-06-15`
    );
    mockSearchTrainsApi.mockRejectedValue(new Error("Backend unavailable"));

    renderWithLanguage(<SearchResultsClient />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Backend unavailable"
    );
    expect(screen.getByRole("button", { name: /Retry/i })).toBeInTheDocument();
  });

  // 11. Search page refresh (URL params re-query)
  it("11. queries search API using URL searchParams on page load/refresh", async () => {
    mockSearchParams = new URLSearchParams(
      `from=${SAMPLE_STATIONS[0]._id}&to=${SAMPLE_STATIONS[1]._id}&date=2027-06-15&passengers=3&sortBy=journeyDuration`
    );

    renderWithLanguage(<SearchResultsClient />);
    await waitFor(() => {
      expect(mockSearchTrainsApi).toHaveBeenCalledWith(
        expect.objectContaining({
          from: SAMPLE_STATIONS[0]._id,
          to: SAMPLE_STATIONS[1]._id,
          date: "2027-06-15",
          passengers: 3,
          sortBy: "journeyDuration",
        })
      );
    });
  });

  // 12. Popular route prefill
  it("12. prefills search form stations when selecting a popular route card", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    renderWithLanguage(<HomePageClient />);
    await waitFor(() => {
      expect(mockFetchActiveStations).toHaveBeenCalled();
    });

    const selectButtons = screen.getAllByRole("button", {
      name: /Select Route/i,
    });
    fireEvent.click(selectButtons[0]); // Dhaka -> Chattogram

    expect(
      screen.getByRole("combobox", { name: /From Station/i })
    ).toHaveValue("Dhaka (Kamalapur) (ঢাকা (কমলাপুর))");
    expect(
      screen.getByRole("combobox", { name: /To Station/i })
    ).toHaveValue("Chattogram (চট্টগ্রাম)");
  });

  // 13. Mobile responsive behavior
  it("13. supports mobile modify search toggle on /search page", async () => {
    mockSearchParams = new URLSearchParams(
      `from=${SAMPLE_STATIONS[0]._id}&to=${SAMPLE_STATIONS[1]._id}&date=2027-06-15`
    );

    renderWithLanguage(<SearchResultsClient />);
    await screen.findByText("Sonar Bangla Express");

    const modifyBtn = screen.getByRole("button", { name: /Modify Search/i });
    fireEvent.click(modifyBtn);
    expect(screen.getByText(/Find Your Train/i)).toBeInTheDocument();
  });
});
