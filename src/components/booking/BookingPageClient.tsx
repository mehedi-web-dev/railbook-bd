"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  TrainFront,
  ArrowLeft,
  ArrowRight,
  Clock,
  Calendar,
  Armchair,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Info,
  XCircle,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useSession } from "@/lib/auth-client";
import {
  cancelBookingApi,
  createBookingApi,
  fetchCoachesByTrainApi,
  fetchScheduleByIdApi,
  fetchSeatAvailabilityApi,
  initiatePaymentApi,
  type BackendBooking,
  type BackendCoach,
  type BookingPassengerPayload,
  type ScheduleDetail,
  type SeatAvailabilityResponse,
} from "@/lib/railway-api";
import { getTomorrowDhakaDate } from "@/lib/date";

function HoldCountdown({
  expiresAt,
  expiredLabel,
  prefixLabel,
}: {
  expiresAt: string;
  expiredLabel: string;
  prefixLabel: string;
}) {
  const [remainingSec, setRemainingSec] = useState<number>(() =>
    Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))
  );

  useEffect(() => {
    const interval = setInterval(() => {
      const diff = Math.max(
        0,
        Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
      );
      setRemainingSec(diff);
      if (diff <= 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  if (remainingSec <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        {expiredLabel}
      </span>
    );
  }

  const mins = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const secs = String(remainingSec % 60).padStart(2, "0");

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F6EF] px-3 py-1 font-mono text-xs font-bold text-[#064E32]">
      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
      <span>
        {prefixLabel}: {mins}:{secs}
      </span>
    </span>
  );
}

interface PassengerDraft {
  fullName: string;
  age: string;
  gender: "Male" | "Female" | "Other";
  idType: "NID" | "BirthCertificate" | "Passport";
  idNumber: string;
  phone: string;
}

export function BookingPageClient() {
  const { lang, t } = useLanguage();
  const { data: session } = useSession();
  const searchParams = useSearchParams();

  const scheduleId = searchParams.get("scheduleId") ?? "";
  const journeyDate = searchParams.get("date") ?? getTomorrowDhakaDate();
  const maxSeats = Math.min(
    4,
    Math.max(1, Number(searchParams.get("passengers") ?? "4") || 4)
  );

  const [schedule, setSchedule] = useState<ScheduleDetail | null>(null);
  const [coaches, setCoaches] = useState<BackendCoach[]>([]);
  const [selectedCoachId, setSelectedCoachId] = useState<string>("");
  const [availability, setAvailability] =
    useState<SeatAvailabilityResponse | null>(null);

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [passengerDrafts, setPassengerDrafts] = useState<
    Record<string, PassengerDraft>
  >({});

  const [submitting, setSubmitting] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<BackendBooking | null>(
    null
  );
  const [cancelling, setCancelling] = useState(false);
  const [initiatingPayment, setInitiatingPayment] = useState(false);

  const loadAvailability = useCallback(
    async (coachId: string) => {
      if (!scheduleId || !journeyDate || !coachId) return;
      setLoadingSeats(true);
      try {
        const data = await fetchSeatAvailabilityApi(
          scheduleId,
          journeyDate,
          coachId
        );
        setAvailability(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : t.auth.errors.genericError
        );
      } finally {
        setLoadingSeats(false);
      }
    },
    [scheduleId, journeyDate, t.auth.errors.genericError]
  );

  useEffect(() => {
    if (!scheduleId) {
      const timer = setTimeout(() => setLoadingInit(false), 0);
      return () => clearTimeout(timer);
    }

    let active = true;
    (async () => {
      try {
        const sched = await fetchScheduleByIdApi(scheduleId);
        if (!active) return;
        setSchedule(sched);

        const coachList = await fetchCoachesByTrainApi(sched.train._id);
        if (!active) return;
        setCoaches(coachList);

        if (coachList.length > 0) {
          const firstCoachId = coachList[0]._id;
          setSelectedCoachId(firstCoachId);
          const avail = await fetchSeatAvailabilityApi(
            scheduleId,
            journeyDate,
            firstCoachId
          );
          if (active) setAvailability(avail);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : t.auth.errors.genericError
          );
        }
      } finally {
        if (active) setLoadingInit(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [scheduleId, journeyDate, t.auth.errors.genericError]);

  const handleSelectCoach = (coachId: string) => {
    setSelectedCoachId(coachId);
    setSelectedSeatIds([]);
    setError(null);
    void loadAvailability(coachId);
  };

  const toggleSeat = (seatId: string) => {
    setError(null);
    setSelectedSeatIds((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((id) => id !== seatId);
      }
      if (prev.length >= 4) {
        return prev;
      }
      const next = [...prev, seatId];
      setPassengerDrafts((drafts) => {
        if (drafts[seatId]) return drafts;
        return {
          ...drafts,
          [seatId]: {
            fullName:
              next.length === 1 && session?.user?.name
                ? session.user.name
                : "",
            age: "25",
            gender: "Male",
            idType: "NID",
            idNumber: "",
            phone: "",
          },
        };
      });
      return next;
    });
  };

  const updatePassengerDraft = (
    seatId: string,
    field: keyof PassengerDraft,
    value: string
  ) => {
    setPassengerDrafts((prev) => ({
      ...prev,
      [seatId]: {
        ...prev[seatId],
        [field]: value,
      },
    }));
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedSeatIds.length === 0) {
      setError(t.booking.selectedSeatsLabel);
      return;
    }

    const passengersPayload: BookingPassengerPayload[] = [];
    for (const seatId of selectedSeatIds) {
      const d = passengerDrafts[seatId];
      if (!d || !d.fullName.trim() || !d.idNumber.trim() || !Number(d.age)) {
        setError(t.auth.errors.requiredField);
        return;
      }
      passengersPayload.push({
        fullName: d.fullName.trim(),
        age: Number(d.age),
        gender: d.gender,
        idType: d.idType,
        idNumber: d.idNumber.trim(),
        ...(d.phone.trim() ? { phone: d.phone.trim() } : {}),
        seatId,
      });
    }

    setSubmitting(true);
    try {
      const booking = await createBookingApi({
        scheduleId,
        coachId: selectedCoachId,
        journeyDate,
        selectedSeats: selectedSeatIds,
        passengers: passengersPayload,
      });
      setCreatedBooking(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
      if (selectedCoachId) {
        void loadAvailability(selectedCoachId);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelHold = async () => {
    if (!createdBooking) return;
    setCancelling(true);
    try {
      const updated = await cancelBookingApi(createdBooking._id);
      setCreatedBooking(updated);
      setSelectedSeatIds([]);
      if (selectedCoachId) {
        void loadAvailability(selectedCoachId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setCancelling(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (!createdBooking || initiatingPayment) return;
    setError(null);
    setInitiatingPayment(true);
    try {
      const res = await initiatePaymentApi(createdBooking._id);
      if (res.checkoutUrl && typeof window !== "undefined") {
        window.location.assign(res.checkoutUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setInitiatingPayment(false);
    }
  };

  if (!scheduleId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-sm text-slate-600">
          {t.searchPage.selectBothStationsError}
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#087443] px-5 py-2.5 text-sm font-semibold text-white"
        >
          {t.searchPage.backToHome}
        </Link>
      </div>
    );
  }

  if (loadingInit) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-[#087443]" />
        <span>{t.searchPage.loadingResults}</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/search"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#087443] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t.searchPage.backToHome}</span>
      </Link>

      {/* Schedule Header */}
      {schedule && (
        <div className="mt-3 rounded-2xl bg-[#064E32] p-6 text-white shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2.5">
                <TrainFront className="h-5 w-5 text-[#E9F6EF]" />
                <h1 className="text-xl font-extrabold sm:text-2xl">
                  {lang === "en" ? schedule.train.name : schedule.train.nameBn}{" "}
                  <span className="font-mono text-base text-[#E9F6EF]">
                    #{schedule.train.trainNumber}
                  </span>
                </h1>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-emerald-100">
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  {lang === "en"
                    ? schedule.departureStation.name
                    : schedule.departureStation.nameBn}
                  <ArrowRight className="h-4 w-4" />
                  {lang === "en"
                    ? schedule.arrivalStation.name
                    : schedule.arrivalStation.nameBn}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  {journeyDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" />
                  {schedule.departureTime} → {schedule.arrivalTime}
                </span>
              </div>
            </div>
            <div className="text-xs text-emerald-100">
              {t.booking.maxSeatsHint} ({maxSeats})
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Booking Created / Countdown Summary */}
      {createdBooking ? (
        <div className="mt-6 rounded-2xl border border-[#087443]/25 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {createdBooking.bookingStatus === "CANCELLED"
                    ? t.booking.bookingCancelled
                    : t.booking.holdSuccessTitle}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {t.booking.bookingReference}:{" "}
                  <strong className="font-mono text-slate-900">
                    {createdBooking.bookingReference}
                  </strong>
                </p>
              </div>
            </div>

            {createdBooking.bookingStatus === "PENDING_PAYMENT" && (
              <HoldCountdown
                expiresAt={createdBooking.expiresAt}
                expiredLabel={t.booking.holdExpired}
                prefixLabel={t.booking.holdExpiresIn}
              />
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                {t.booking.statusLabel}
              </p>
              <p className="mt-1 text-sm font-bold text-[#064E32]">
                {createdBooking.bookingStatus} ({createdBooking.paymentStatus})
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                {t.booking.seatsLabel}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {createdBooking.coach.coachCode} •{" "}
                {createdBooking.passengers.map((p) => p.seatNumber).join(", ")}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase text-slate-500">
                {t.searchPage.fareLabel}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {createdBooking.totalAmount !== null
                  ? `৳${createdBooking.totalAmount}`
                  : t.searchPage.fareUnavailable}
              </p>
            </div>
          </div>

          {createdBooking.bookingStatus === "PENDING_PAYMENT" && (
            <div className="mt-5 flex flex-col justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5 text-sm text-amber-900">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>{t.booking.paymentPhaseNotice}</span>
              </div>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelHold}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
              >
                <XCircle className="h-4 w-4" />
                <span>
                  {cancelling ? t.booking.cancelling : t.booking.cancelHold}
                </span>
              </button>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {createdBooking.bookingStatus === "PENDING_PAYMENT" && (
              <button
                type="button"
                disabled={initiatingPayment}
                onClick={handleProceedToPayment}
                className="inline-flex items-center gap-2 rounded-xl bg-[#087443] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#064E32] disabled:opacity-60"
              >
                {initiatingPayment && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                <span>
                  {initiatingPayment
                    ? t.payment.initiatingPayment
                    : t.payment.proceedToPayment}
                </span>
              </button>
            )}
            <Link
              href="/dashboard"
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t.auth.myDashboard}
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Coach & Visual Seat Map */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <h2 className="text-base font-bold text-slate-900">
              {t.booking.selectCoach}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {coaches.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => handleSelectCoach(c._id)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    selectedCoachId === c._id
                      ? "border-[#087443] bg-[#087443] text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-[#087443]/40"
                  }`}
                >
                  {c.coachCode} ({c.coachClass})
                </button>
              ))}
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {t.booking.seatMapTitle}
                </h3>
                <span className="text-xs font-medium text-slate-500">
                  {selectedSeatIds.length}/4
                </span>
              </div>

              {/* Legend */}
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded border border-slate-300 bg-white" />
                  {t.booking.legendAvailable}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-[#087443]" />
                  {t.booking.legendSelected}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-amber-200" />
                  {t.booking.legendHeld}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-slate-300" />
                  {t.booking.legendBooked}
                </span>
              </div>

              {loadingSeats ? (
                <div className="mt-6 flex items-center justify-center py-10 text-xs text-slate-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#087443]" />
                  {t.searchPage.loadingCoaches}
                </div>
              ) : availability ? (
                <div
                  className="mt-5 grid gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                  style={{
                    gridTemplateColumns: `repeat(${Math.min(
                      availability.coach.seatLayout.columns || 4,
                      6
                    )}, minmax(0, 1fr))`,
                  }}
                >
                  {availability.seats.map((seat) => {
                    const isSelected = selectedSeatIds.includes(seat._id);
                    const isAvailable = seat.status === "AVAILABLE";
                    const isHeld = seat.status === "HELD";

                    return (
                      <button
                        key={seat._id}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => toggleSeat(seat._id)}
                        aria-pressed={isSelected}
                        className={`flex flex-col items-center justify-center rounded-lg border py-2.5 font-mono text-xs font-bold transition-colors ${
                          isSelected
                            ? "border-[#064E32] bg-[#087443] text-white"
                            : isAvailable
                              ? "border-slate-200 bg-white text-slate-800 hover:border-[#087443] hover:bg-[#E9F6EF]"
                              : isHeld
                                ? "cursor-not-allowed border-amber-200 bg-amber-100 text-amber-800"
                                : "cursor-not-allowed border-slate-200 bg-slate-200 text-slate-500"
                        }`}
                      >
                        <Armchair className="mb-0.5 h-3.5 w-3.5" />
                        <span>{seat.seatNumber}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {/* Right: Passenger Details Form */}
          <form
            onSubmit={handleCreateBooking}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7"
          >
            <h2 className="text-base font-bold text-slate-900">
              {t.booking.passengerDetailsTitle}
            </h2>

            {selectedSeatIds.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                {t.booking.pageSubtitle}
              </p>
            ) : (
              <div className="mt-4 space-y-5">
                {selectedSeatIds.map((seatId) => {
                  const seatObj = availability?.seats.find(
                    (s) => s._id === seatId
                  );
                  const draft = passengerDrafts[seatId] ?? {
                    fullName: "",
                    age: "25",
                    gender: "Male",
                    idType: "NID",
                    idNumber: "",
                    phone: "",
                  };

                  return (
                    <div
                      key={seatId}
                      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                    >
                      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-[#064E32]">
                        {t.booking.passengerForSeat}{" "}
                        {seatObj?.seatNumber ?? seatId}
                      </p>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            {t.booking.fullName}
                          </label>
                          <input
                            type="text"
                            required
                            value={draft.fullName}
                            onChange={(e) =>
                              updatePassengerDraft(
                                seatId,
                                "fullName",
                                e.target.value
                              )
                            }
                            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#087443] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            {t.booking.age}
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={120}
                            required
                            value={draft.age}
                            onChange={(e) =>
                              updatePassengerDraft(seatId, "age", e.target.value)
                            }
                            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#087443] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            {t.booking.gender}
                          </label>
                          <select
                            value={draft.gender}
                            onChange={(e) =>
                              updatePassengerDraft(
                                seatId,
                                "gender",
                                e.target.value
                              )
                            }
                            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#087443] focus:outline-none"
                          >
                            <option value="Male">{t.booking.male}</option>
                            <option value="Female">{t.booking.female}</option>
                            <option value="Other">{t.booking.other}</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            {t.booking.idType}
                          </label>
                          <select
                            value={draft.idType}
                            onChange={(e) =>
                              updatePassengerDraft(
                                seatId,
                                "idType",
                                e.target.value
                              )
                            }
                            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#087443] focus:outline-none"
                          >
                            <option value="NID">{t.booking.nid}</option>
                            <option value="BirthCertificate">
                              {t.booking.birthCert}
                            </option>
                            <option value="Passport">
                              {t.booking.passport}
                            </option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-xs font-semibold text-slate-700">
                            {t.booking.idNumber}
                          </label>
                          <input
                            type="text"
                            required
                            value={draft.idNumber}
                            onChange={(e) =>
                              updatePassengerDraft(
                                seatId,
                                "idNumber",
                                e.target.value
                              )
                            }
                            className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#087443] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#087443] px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#064E32] disabled:opacity-65"
                >
                  {submitting && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  <span>
                    {submitting
                      ? t.booking.holdingSeats
                      : t.booking.confirmHoldButton}
                  </span>
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
