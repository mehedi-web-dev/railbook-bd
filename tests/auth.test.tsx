import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LanguageProvider } from "@/context/LanguageContext";
import { Navbar } from "@/components/Navbar";
import { LoginForm } from "@/components/auth/LoginForm";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { AuthGuard } from "@/components/AuthGuard";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { sanitizeCallbackUrl } from "@/lib/redirect";

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockRefresh = vi.fn();
let mockPathname = "/dashboard";
let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    refresh: mockRefresh,
  }),
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
}));

const mockSignInEmail = vi.fn();
const mockSignUpEmail = vi.fn();
const mockSignOut = vi.fn();
const mockRequestPasswordReset = vi.fn();
const mockResetPassword = vi.fn();
const mockRefetch = vi.fn();

let mockSessionState: {
  data: {
    user: {
      id: string;
      name: string;
      email: string;
      emailVerified?: boolean;
      phone?: string;
      preferredLanguage?: string;
      role?: string;
      image?: string | null;
    };
    session: { id: string };
  } | null;
  isPending: boolean;
} = {
  data: null,
  isPending: false,
};

vi.mock("@/lib/auth-client", () => ({
  useSession: () => ({
    ...mockSessionState,
    refetch: mockRefetch,
  }),
  signIn: {
    email: (...args: unknown[]) => mockSignInEmail(...args),
  },
  signUp: {
    email: (...args: unknown[]) => mockSignUpEmail(...args),
  },
  signOut: (...args: unknown[]) => mockSignOut(...args),
  requestPasswordReset: (...args: unknown[]) =>
    mockRequestPasswordReset(...args),
  resetPassword: (...args: unknown[]) => mockResetPassword(...args),
}));

function renderWithLanguage(ui: React.ReactElement) {
  return render(<LanguageProvider>{ui}</LanguageProvider>);
}

describe("RailBook BD — Phase 04 Frontend Authentication & UI Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/dashboard";
    mockSearchParams = new URLSearchParams();
    mockSessionState = { data: null, isPending: false };
    mockRefetch.mockResolvedValue(undefined);
  });

  // 1. Login page renders
  it("1. renders the login form with email, password, and submit button", () => {
    renderWithLanguage(<LoginForm />);
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sign In/i })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Forgot Password/i })
    ).toHaveAttribute("href", "/forgot-password");
  });

  // 2. Registration page renders
  it("2. renders the registration form with all required and optional fields", () => {
    renderWithLanguage(<RegisterForm />);
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email Address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Phone Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Preferred Language/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm Password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Create Account/i })
    ).toBeInTheDocument();
  });

  // 3. Empty login form validation
  it("3. shows required field validation errors when submitting empty login form", async () => {
    renderWithLanguage(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: /Sign In/i }));
    const errors = await screen.findAllByText(/This field is required/i);
    expect(errors.length).toBe(2);
    expect(mockSignInEmail).not.toHaveBeenCalled();
  });

  // 4. Invalid email validation
  it("4. shows invalid email error when email format is invalid", async () => {
    renderWithLanguage(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "not-an-email" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "Secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In/i }));
    expect(
      await screen.findByText(/Please enter a valid email address/i)
    ).toBeInTheDocument();
    expect(mockSignInEmail).not.toHaveBeenCalled();
  });

  // 5. Password mismatch validation
  it("5. shows password mismatch error on registration when passwords differ", async () => {
    renderWithLanguage(<RegisterForm />);
    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "Karim Ahmed" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "karim@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "StrongPass1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "DifferentPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    expect(
      await screen.findByText(/Passwords do not match/i)
    ).toBeInTheDocument();
    expect(mockSignUpEmail).not.toHaveBeenCalled();
  });

  // 6. Successful login with mocked backend & safe callbackUrl
  it("6. logs in successfully and redirects to safe callbackUrl", async () => {
    mockSearchParams = new URLSearchParams("callbackUrl=/dashboard");
    mockSignInEmail.mockResolvedValue({
      data: { user: { id: "u1", name: "Karim", email: "karim@example.com" } },
      error: null,
    });

    renderWithLanguage(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "karim@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "StrongPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In/i }));

    await waitFor(() => {
      expect(mockSignInEmail).toHaveBeenCalledWith({
        email: "karim@example.com",
        password: "StrongPass1",
        rememberMe: true,
      });
      expect(mockPush).toHaveBeenCalledWith("/dashboard");
    });
  });

  // Open redirect prevention check
  it("prevents open redirect URLs in sanitizeCallbackUrl", () => {
    expect(sanitizeCallbackUrl("https://evil.com")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("//evil.com")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("javascript:alert(1)")).toBe("/dashboard");
    expect(sanitizeCallbackUrl("/dashboard")).toBe("/dashboard");
  });

  // 7. Incorrect login error handling
  it("7. displays error alert on incorrect login credentials", async () => {
    mockSignInEmail.mockResolvedValue({
      data: null,
      error: { status: 401, message: "Invalid email or password" },
    });

    renderWithLanguage(<LoginForm />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "karim@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "WrongPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /Invalid email or password/i
    );
  });

  // 8. Registration success state (never sends role, respects unverified email)
  it("8. registers user without role and shows unverified status when emailVerified is false", async () => {
    mockSignUpEmail.mockResolvedValue({
      data: {
        token: "sess-token",
        user: {
          id: "u2",
          name: "Nusrat Jahan",
          email: "nusrat@example.com",
          emailVerified: false,
        },
      },
      error: null,
    });

    renderWithLanguage(<RegisterForm />);
    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "Nusrat Jahan" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "nusrat@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "StrongPass1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "StrongPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    await waitFor(() => {
      expect(mockSignUpEmail).toHaveBeenCalledTimes(1);
    });

    const sentPayload = mockSignUpEmail.mock.calls[0][0] as Record<
      string,
      unknown
    >;
    expect(sentPayload).not.toHaveProperty("role");
    expect(
      await screen.findByText(/Account Created Successfully/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/unverified/i)).toBeInTheDocument();
  });

  // 9. Duplicate email error
  it("9. displays duplicate email error when email already exists", async () => {
    mockSignUpEmail.mockResolvedValue({
      data: null,
      error: { status: 422, message: "User already exists" },
    });

    renderWithLanguage(<RegisterForm />);
    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "Nusrat Jahan" },
    });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "nusrat@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "StrongPass1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "StrongPass1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Create Account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /already exists/i
    );
  });

  // 10. Session-aware Navbar
  it("10. renders Login/Register when logged out and user profile menu when logged in", () => {
    const { rerender } = renderWithLanguage(<Navbar />);
    expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute(
      "href",
      "/login"
    );
    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute(
      "href",
      "/register"
    );
    expect(
      screen.queryByText(/Passenger registration and login will be enabled/i)
    ).not.toBeInTheDocument();

    mockSessionState = {
      isPending: false,
      data: {
        session: { id: "s1" },
        user: {
          id: "u1",
          name: "Tanvir Hasan",
          email: "tanvir@example.com",
          role: "user",
        },
      },
    };
    rerender(
      <LanguageProvider>
        <Navbar />
      </LanguageProvider>
    );
    expect(screen.getByText("Tanvir Hasan")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
  });

  // 11. Logout functionality
  it("11. calls signOut and redirects home when clicking Sign Out in Navbar", async () => {
    mockSignOut.mockResolvedValue({ data: { success: true }, error: null });
    mockSessionState = {
      isPending: false,
      data: {
        session: { id: "s1" },
        user: {
          id: "u1",
          name: "Tanvir Hasan",
          email: "tanvir@example.com",
        },
      },
    };

    renderWithLanguage(<Navbar />);
    fireEvent.click(screen.getByRole("button", { name: /Tanvir Hasan/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Sign Out/i }));

    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith("/");
    });
  });

  // 12. Unauthenticated dashboard redirect
  it("12. redirects unauthenticated user from protected dashboard to login with callbackUrl", async () => {
    mockSessionState = { data: null, isPending: false };
    mockPathname = "/dashboard";

    renderWithLanguage(
      <AuthGuard>
        <div>Protected Content</div>
      </AuthGuard>
    );

    expect(screen.queryByText("Protected Content")).not.toBeInTheDocument();
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(
        "/login?callbackUrl=%2Fdashboard"
      );
    });
  });

  // 13. Authenticated dashboard rendering
  it("13. renders authenticated user dashboard with profile and account details", () => {
    mockSessionState = {
      isPending: false,
      data: {
        session: { id: "s1" },
        user: {
          id: "usr-99",
          name: "Farhana Rahman",
          email: "farhana@railbook.bd",
          phone: "+8801711000000",
          preferredLanguage: "bn",
          emailVerified: false,
          role: "user",
        },
      },
    };

    renderWithLanguage(<DashboardClient />);
    expect(screen.getByText(/Welcome back, Farhana Rahman/i)).toBeInTheDocument();
    expect(screen.getByText("farhana@railbook.bd")).toBeInTheDocument();
    expect(screen.getByText("+8801711000000")).toBeInTheDocument();
    expect(screen.getByText("Pending Verification")).toBeInTheDocument();
    expect(screen.getByText("usr-99")).toBeInTheDocument();
  });

  // 14. Forgot password flow
  it("14. submits forgot password request and shows honest SMTP-aware confirmation", async () => {
    mockRequestPasswordReset.mockResolvedValue({
      data: { status: true },
      error: null,
    });

    renderWithLanguage(<ForgotPasswordForm />);
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "farhana@railbook.bd" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Request Password Reset/i })
    );

    await waitFor(() => {
      expect(mockRequestPasswordReset).toHaveBeenCalledTimes(1);
    });
    expect(
      await screen.findByText(/Reset Request Processed/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/SMTP delivery is configured/i)
    ).toBeInTheDocument();
  });

  // 15. Reset password flow
  it("15. submits reset password with token and redirects to login", async () => {
    mockSearchParams = new URLSearchParams("token=valid-reset-token");
    mockResetPassword.mockResolvedValue({
      data: { status: true },
      error: null,
    });

    renderWithLanguage(<ResetPasswordForm />);
    fireEvent.change(screen.getByLabelText("New Password"), {
      target: { value: "NewStrong1" },
    });
    fireEvent.change(screen.getByLabelText("Confirm Password"), {
      target: { value: "NewStrong1" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Reset Password/i }));

    await waitFor(() => {
      expect(mockResetPassword).toHaveBeenCalledWith({
        newPassword: "NewStrong1",
        token: "valid-reset-token",
      });
    });
    expect(
      await screen.findByText(/Your password has been updated/i)
    ).toBeInTheDocument();
  });

  // 16. Bangla / English translations
  it("16. switches authentication UI labels between English and Bangla", () => {
    renderWithLanguage(
      <>
        <Navbar />
        <LoginForm />
      </>
    );

    expect(screen.getByRole("button", { name: /Sign In/i })).toBeInTheDocument();

    const banglaButtons = screen.getAllByRole("button", { name: "বাংলা" });
    fireEvent.click(banglaButtons[0]);

    expect(
      screen.getByRole("button", { name: "লগইন" })
    ).toBeInTheDocument();
    expect(screen.getByLabelText("ইমেইল ঠিকানা")).toBeInTheDocument();
  });

  // 17. Mobile responsive layout
  it("17. toggles mobile navigation drawer and displays auth links", () => {
    renderWithLanguage(<Navbar />);
    const toggleBtn = screen.getByRole("button", {
      name: /Toggle navigation menu/i,
    });
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("navigation", { name: /Mobile Navigation/i })
    ).toBeInTheDocument();
  });
});
