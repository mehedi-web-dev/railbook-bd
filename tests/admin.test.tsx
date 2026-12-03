import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";
import { AdminGuard } from "@/components/admin/AdminGuard";
import AdminOverviewPage from "@/app/admin/page";

const mockReplace = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockReplace, refresh: vi.fn() }),
  usePathname: () => "/admin",
}));

let mockSessionState: {
  data: { user: { id: string; name: string; role?: string } } | null;
  isPending: boolean;
} = { data: null, isPending: false };

vi.mock("@/lib/auth-client", () => ({
  useSession: () => mockSessionState,
  signOut: vi.fn(),
}));

const mockVerifyAdminAccessApi = vi.fn();
const mockFetchAdminOverviewApi = vi.fn();

vi.mock("@/lib/admin-api", () => ({
  verifyAdminAccessApi: (...args: unknown[]) =>
    mockVerifyAdminAccessApi(...args),
  fetchAdminOverviewApi: (...args: unknown[]) =>
    mockFetchAdminOverviewApi(...args),
}));

function renderWithLanguage(ui: React.ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

describe("RailBook BD — Phase 09 Frontend Admin Guard & Overview Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSessionState = { data: null, isPending: false };
  });

  it("1. redirects unauthenticated user from /admin to /login", async () => {
    renderWithLanguage(
      <AdminGuard>
        <div>Secret Admin Area</div>
      </AdminGuard>
    );

    expect(screen.queryByText("Secret Admin Area")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(
        "/login?callbackUrl=%2Fadmin"
      );
    });
  });

  it("2. displays 403 Forbidden when regular user fails server-side admin check", async () => {
    mockSessionState = {
      isPending: false,
      data: { user: { id: "u1", name: "Regular User", role: "user" } },
    };
    mockVerifyAdminAccessApi.mockRejectedValue(
      new Error("Admin access required")
    );

    renderWithLanguage(
      <AdminGuard>
        <div>Secret Admin Area</div>
      </AdminGuard>
    );

    expect(
      await screen.findByText(/403 — Admin Access Required/i)
    ).toBeInTheDocument();
    expect(screen.queryByText("Secret Admin Area")).not.toBeInTheDocument();
  });

  it("3. renders Admin Overview metrics when server-side admin check succeeds", async () => {
    mockSessionState = {
      isPending: false,
      data: { user: { id: "a1", name: "Admin", role: "admin" } },
    };
    mockVerifyAdminAccessApi.mockResolvedValue({ userId: "a1", role: "admin" });
    mockFetchAdminOverviewApi.mockResolvedValue({
      totalUsers: 12,
      totalStations: 7,
      totalActiveTrains: 6,
      totalRoutes: 6,
      totalSchedules: 6,
      totalBookings: 4,
      confirmedBookings: 2,
      pendingBookings: 1,
      cancelledBookings: 1,
      totalPayments: 2,
      successfulPayments: 2,
      failedPayments: 0,
      refundRequiredPayments: 0,
      verifiedRevenue: 1390,
      currency: "BDT",
    });

    renderWithLanguage(<AdminOverviewPage />);

    expect(await screen.findByText("৳1390 BDT")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
  });
});
