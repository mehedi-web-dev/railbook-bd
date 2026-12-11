import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";
import AdminFaresPage from "@/app/admin/fares/page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/admin/fares",
}));

vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({
    data: {
      user: {
        id: "admin-1",
        name: "Admin User",
        email: "admin@railbook.bd",
        role: "admin",
      },
    },
    isPending: false,
  }),
  signOut: vi.fn(),
}));

const mockAdminListFaresApi = vi.fn();
const mockAdminListStationsApi = vi.fn();
const mockVerifyAdminAccessApi = vi.fn();

vi.mock("@/lib/admin-api", () => ({
  verifyAdminAccessApi: (...args: unknown[]) =>
    mockVerifyAdminAccessApi(...args),
  adminListFaresApi: (...args: unknown[]) => mockAdminListFaresApi(...args),
  adminListStationsApi: (...args: unknown[]) =>
    mockAdminListStationsApi(...args),
  adminCreateFareApi: vi.fn(),
  adminSubmitFareApi: vi.fn(),
  adminApproveFareApi: vi.fn(),
  adminRejectFareApi: vi.fn(),
  adminExpireFareApi: vi.fn(),
  adminCreateFareVersionApi: vi.fn(),
}));

describe("RailBook BD — Phase 19 Admin Fare Management UI Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockVerifyAdminAccessApi.mockResolvedValue({
      userId: "admin-1",
      role: "admin",
    });
    mockAdminListStationsApi.mockResolvedValue({ items: [], pagination: {} });
  });

  it("renders fare records with status badge and source evidence", async () => {
    mockAdminListFaresApi.mockResolvedValue({
      items: [
        {
          _id: "fare-1",
          originStation: { _id: "s1", name: "Dhaka", nameBn: "ঢাকা", code: "DA" },
          destinationStation: {
            _id: "s2",
            name: "Chattogram",
            nameBn: "চট্টগ্রাম",
            code: "CGP",
          },
          coachClass: "Snigdha",
          baseFare: 600,
          vat: 60,
          serviceCharge: 15,
          totalFare: 675,
          currency: "BDT",
          effectiveFrom: "2026-12-15T00:00:00Z",
          effectiveUntil: null,
          sourceDocumentTitle: "Eastern Zone Fare Chart",
          sourceUrl: "https://railway.gov.bd/",
          sourcePublicationDate: null,
          retrievedDate: "2026-12-11",
          verificationStatus: "PENDING_REVIEW",
          dataSource: "official_verified",
          version: 1,
          createdBy: "admin-1",
          submittedBy: "admin-1",
          reviewedBy: null,
          verifiedAt: null,
          rejectionReason: null,
          history: [],
          createdAt: "2026-12-11T00:00:00Z",
        },
      ],
      pagination: { total: 1, page: 1, limit: 30, totalPages: 1 },
    });

    render(
      <LanguageProvider>
        <AdminFaresPage />
      </LanguageProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/DA → CGP \(Snigdha\)/i)).toBeInTheDocument();
      expect(screen.getByText("৳675 BDT")).toBeInTheDocument();
      expect(screen.getByText("Eastern Zone Fare Chart")).toBeInTheDocument();
    });
  });
});
