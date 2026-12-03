"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  Globe,
  ShieldCheck,
  Clock,
  TrainFront,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Search,
  Loader2,
  XCircle,
  CreditCard,
  Ticket,
  Download,
  Printer,
  ExternalLink,
  X,
} from "lucide-react";
import { useSession, signOut } from "@/lib/auth-client";
import { useLanguage } from "@/context/LanguageContext";
import {
  cancelBookingApi,
  fetchMyBookingsApi,
  fetchMyPaymentsApi,
  fetchMyTicketsApi,
  getTicketPdfUrl,
  initiatePaymentApi,
  type BackendBooking,
  type DigitalTicketItem,
  type PaymentTransactionItem,
} from "@/lib/railway-api";

interface ExtendedUser {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  image?: string | null;
  phone?: string | null;
  preferredLanguage?: string | null;
  role?: string | null;
}

export function DashboardClient() {
  const { lang, t } = useLanguage();
  const { data: session, refetch } = useSession();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [bookings, setBookings] = useState<BackendBooking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [payments, setPayments] = useState<PaymentTransactionItem[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [tickets, setTickets] = useState<DigitalTicketItem[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketsError, setTicketsError] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] =
    useState<DigitalTicketItem | null>(null);

  const user = session?.user as ExtendedUser | undefined;

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchMyBookingsApi()
      .then((res) => {
        if (active) setBookings(res.items);
      })
      .catch(() => {
        // Keep empty list gracefully if backend is unreachable in unit tests
      })
      .finally(() => {
        if (active) setBookingsLoading(false);
      });

    fetchMyPaymentsApi()
      .then((res) => {
        if (active) setPayments(res.items);
      })
      .catch(() => {
        // Keep empty list gracefully
      })
      .finally(() => {
        if (active) setPaymentsLoading(false);
      });

    fetchMyTicketsApi()
      .then((res) => {
        if (active) {
          setTickets(res.tickets);
          setTicketsError(null);
        }
      })
      .catch(() => {
        if (active) setTicketsError("load_error");
      })
      .finally(() => {
        if (active) setTicketsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  const handlePayBooking = async (bookingId: string) => {
    if (payingId) return;
    setPaymentError(null);
    setPayingId(bookingId);
    try {
      const res = await initiatePaymentApi(bookingId);
      if (res.checkoutUrl && typeof window !== "undefined") {
        window.location.assign(res.checkoutUrl);
      }
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : t.auth.errors.genericError
      );
    } finally {
      setPayingId(null);
    }
  };

  const handleCancelBooking = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      const updated = await cancelBookingApi(bookingId);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? updated : b))
      );
    } finally {
      setCancellingId(null);
    }
  };

  const userInitial = user.name?.trim()?.charAt(0)?.toUpperCase() ?? "U";
  const preferredLangLabel =
    user.preferredLanguage === "bn"
      ? t.auth.languageBangla
      : t.auth.languageEnglish;
  const roleLabel =
    user.role === "admin" ? t.dashboard.roleAdmin : t.dashboard.roleUser;

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      if (typeof refetch === "function") {
        await refetch();
      }
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-[#064E32] p-6 text-white shadow-sm sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt={user.name}
              className="h-14 w-14 rounded-full border-2 border-white/25 object-cover"
            />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-white/25 bg-[#087443] text-xl font-bold text-white">
              {userInitial}
            </span>
          )}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#E9F6EF]">
              {t.dashboard.eyebrow}
            </p>
            <h1 className="mt-1 text-xl font-extrabold sm:text-2xl">
              {t.dashboard.welcomePrefix} {user.name}
            </h1>
            <p className="mt-1 text-sm text-emerald-100/85">
              {t.dashboard.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20 disabled:opacity-60 sm:self-center"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>{t.auth.signOut}</span>
        </button>
      </div>

      {/* Main Content Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile Information Card */}
        <section
          aria-labelledby="profile-info-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-2"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E9F6EF] text-[#087443]">
              <User className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id="profile-info-heading"
              className="text-lg font-bold text-slate-900"
            >
              {t.dashboard.profileTitle}
            </h2>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <User className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                {t.dashboard.nameLabel}
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                {user.name}
              </dd>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Mail className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                {t.dashboard.emailLabel}
              </dt>
              <dd className="mt-1.5 break-all text-sm font-semibold text-slate-900">
                {user.email}
              </dd>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Phone className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                {t.dashboard.phoneLabel}
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                {user.phone?.trim() ? user.phone : t.dashboard.notProvided}
              </dd>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Globe className="h-3.5 w-3.5 text-[#087443]" aria-hidden="true" />
                {t.dashboard.languageLabel}
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                {preferredLangLabel}
              </dd>
            </div>
          </dl>
        </section>

        {/* Account Details Card */}
        <section
          aria-labelledby="account-details-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E9F6EF] text-[#087443]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2
              id="account-details-heading"
              className="text-lg font-bold text-slate-900"
            >
              {t.dashboard.accountTitle}
            </h2>
          </div>

          <dl className="mt-5 space-y-4">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t.dashboard.verificationLabel}
              </dt>
              <dd className="mt-1.5">
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F6EF] px-3 py-1 text-xs font-semibold text-[#064E32]">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.dashboard.verified}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.dashboard.unverified}
                  </span>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t.dashboard.roleLabel}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {roleLabel}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t.dashboard.accountIdLabel}
              </dt>
              <dd className="mt-1 break-all font-mono text-xs text-slate-600">
                {user.id}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Bookings & Seat Holds Section */}
      <section
        aria-labelledby="bookings-placeholder-heading"
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
              <TrainFront className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="bookings-placeholder-heading"
                className="text-base font-bold text-slate-900 sm:text-lg"
              >
                {t.dashboard.bookingSectionTitle}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                {t.dashboard.bookingSectionDesc}
              </p>
            </div>
          </div>

          <Link
            href="/#search"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#087443] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#064E32]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{t.dashboard.planTripButton}</span>
          </Link>
        </div>

        {bookingsLoading ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#087443]" />
            <span>{t.booking.loadingBookings}</span>
          </div>
        ) : bookings.length === 0 ? (
          <p className="mt-6 flex items-center gap-2 text-sm text-slate-500">
            <Clock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{t.booking.noBookingsYet}</span>
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {bookings.map((b) => (
              <div
                key={b._id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {b.bookingReference}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        b.bookingStatus === "PENDING_PAYMENT"
                          ? "bg-amber-100 text-amber-800"
                          : b.bookingStatus === "CONFIRMED"
                            ? "bg-[#E9F6EF] text-[#064E32]"
                            : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {b.bookingStatus}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {lang === "en" ? b.train.name : b.train.nameBn} (#
                    {b.train.trainNumber}) •{" "}
                    {lang === "en"
                      ? b.departureStation.name
                      : b.departureStation.nameBn}{" "}
                    →{" "}
                    {lang === "en"
                      ? b.arrivalStation.name
                      : b.arrivalStation.nameBn}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {b.journeyDate} • {b.coach.coachCode} ({b.coachClass}) •{" "}
                    {t.booking.seatsLabel}:{" "}
                    {b.passengers.map((p) => p.seatNumber).join(", ")}
                  </p>
                </div>

                {b.bookingStatus === "PENDING_PAYMENT" && (
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                    <button
                      type="button"
                      disabled={payingId === b._id}
                      onClick={() => void handlePayBooking(b._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#087443] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#064E32] disabled:opacity-60"
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      <span>
                        {payingId === b._id
                          ? t.payment.initiatingPayment
                          : t.payment.proceedToPayment}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={cancellingId === b._id}
                      onClick={() => void handleCancelBooking(b._id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>
                        {cancellingId === b._id
                          ? t.booking.cancelling
                          : t.booking.cancelHold}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {paymentError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{paymentError}</span>
          </div>
        )}
      </section>

      {/* Payment History Section */}
      <section
        aria-labelledby="payment-history-heading"
        className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
            <CreditCard className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="payment-history-heading"
              className="text-base font-bold text-slate-900 sm:text-lg"
            >
              {t.payment.historyTitle}
            </h2>
            <p className="text-xs text-slate-600">
              {t.payment.historySubtitle}
            </p>
          </div>
        </div>

        {paymentsLoading ? (
          <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#087443]" />
            <span>{t.payment.loadingTransactions}</span>
          </div>
        ) : payments.length === 0 ? (
          <p className="mt-5 text-sm text-slate-500">
            {t.payment.noTransactions}
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.payment.transactionId}
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.booking.bookingReference}
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.payment.amountLabel}
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.payment.methodLabel}
                  </th>
                  <th className="py-2.5 pr-4 font-semibold">
                    {t.booking.statusLabel}
                  </th>
                  <th className="py-2.5 font-semibold">
                    {t.payment.dateLabel}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((tx) => (
                  <tr key={tx._id}>
                    <td className="py-3 pr-4 font-mono font-semibold text-slate-900">
                      {tx.transactionId}
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-700">
                      {tx.booking?.bookingReference ?? "—"}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-slate-900">
                      ৳{tx.amount} {tx.currency}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {tx.paymentMethod ?? "SSLCommerz"}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          tx.paymentStatus === "PAID"
                            ? "bg-[#E9F6EF] text-[#064E32]"
                            : tx.paymentStatus === "REFUND_REQUIRED"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {tx.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 text-slate-500">
                      {new Date(tx.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* My Digital Tickets */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Ticket className="h-5 w-5 text-[#086A42]" />
              {t.tickets.myTicketsTitle}
            </h2>
            <p className="text-xs text-slate-500">{t.tickets.myTicketsSubtitle}</p>
          </div>
        </div>

        {ticketsLoading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#086A42]" />
            {t.tickets.loading}
          </div>
        ) : ticketsError ? (
          <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {t.tickets.errorLoad}
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
            {t.tickets.noTickets}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-[#086A42]/40"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#086A42]">
                      {ticket.ticketReference}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        ticket.ticketStatus === "ISSUED"
                          ? "bg-[#E9F6EF] text-[#064E32]"
                          : ticket.ticketStatus === "CANCELLED"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {ticket.ticketStatus}
                    </span>
                  </div>

                  {ticket.booking && (
                    <div className="text-sm text-slate-700">
                      <p className="font-semibold text-slate-900">
                        {ticket.booking.train?.name ?? "RailBook Train"}{" "}
                        {ticket.booking.train?.trainNumber
                          ? `(${ticket.booking.train.trainNumber})`
                          : ""}
                      </p>
                      <p className="text-xs text-slate-600">
                        {ticket.booking.originStation?.name ?? "Origin"} →{" "}
                        {ticket.booking.destinationStation?.name ?? "Destination"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {ticket.booking.journeyDate} •{" "}
                        {ticket.booking.departureTime ?? "Unavailable"} •{" "}
                        {t.tickets.seats}:{" "}
                        {ticket.booking.passengers
                          .map((p) => p.seatNumber)
                          .join(", ") || "Unavailable"}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setSelectedTicket(ticket)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {t.tickets.viewDetails}
                  </button>
                  <a
                    href={getTicketPdfUrl(ticket.ticketReference)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#086A42] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#064E32]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t.tickets.downloadPdf}
                  </a>
                  <Link
                    href={`/ticket/verify/${ticket.ticketReference}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#086A42] hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t.tickets.verifyOnline}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {selectedTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t.tickets.ticketRef}
                </p>
                <h3 className="font-mono text-lg font-extrabold text-[#086A42]">
                  {selectedTicket.ticketReference}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                aria-label={t.tickets.closeModal}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3">
                <div>
                  <span className="text-xs text-slate-500">
                    {t.tickets.bookingRef}
                  </span>
                  <p className="font-mono font-semibold text-slate-900">
                    {selectedTicket.booking?.bookingReference ?? "Unavailable"}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">
                    {t.tickets.issuedAt}
                  </span>
                  <p className="font-semibold text-slate-900">
                    {new Date(selectedTicket.issuedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              {selectedTicket.booking && (
                <>
                  <div>
                    <span className="text-xs text-slate-500">Train & Route</span>
                    <p className="font-semibold text-slate-900">
                      {selectedTicket.booking.train?.name ?? "Unavailable"} (
                      {selectedTicket.booking.originStation?.name ?? "—"} →{" "}
                      {selectedTicket.booking.destinationStation?.name ?? "—"})
                    </p>
                    <p className="text-xs text-slate-500">
                      {selectedTicket.booking.journeyDate} •{" "}
                      {selectedTicket.booking.departureTime ?? "Unavailable"} •{" "}
                      {selectedTicket.booking.coachName}
                    </p>
                  </div>

                  <div>
                    <span className="text-xs text-slate-500">
                      {t.tickets.passengers}
                    </span>
                    <ul className="mt-1 space-y-1">
                      {selectedTicket.booking.passengers.map((p, idx) => (
                        <li
                          key={`${p.fullName}-${idx}`}
                          className="flex justify-between rounded-lg border border-slate-100 px-3 py-1.5 text-xs"
                        >
                          <span className="font-medium text-slate-900">
                            {p.fullName}
                          </span>
                          <span className="font-mono text-slate-600">
                            {p.seatNumber}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              )}
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                {t.tickets.printTicket}
              </button>
              <a
                href={getTicketPdfUrl(selectedTicket.ticketReference)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#086A42] px-4 py-2 text-xs font-semibold text-white hover:bg-[#064E32]"
              >
                <Download className="h-4 w-4" />
                {t.tickets.downloadPdf}
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
