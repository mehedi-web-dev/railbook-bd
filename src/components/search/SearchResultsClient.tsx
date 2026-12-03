"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  TrainFront,
  ArrowRight,
  Clock,
  Calendar,
  Users,
  AlertCircle,
  Info,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Moon,
  ArrowLeft,
  Loader2,
  Armchair,
} from "lucide-react";
import { TrainSearchForm } from "@/components/TrainSearchForm";
import { useLanguage } from "@/context/LanguageContext";
import { formatDurationMinutes, getTomorrowDhakaDate } from "@/lib/date";
import {
  fetchActiveStations,
  fetchCoachesByTrainApi,
  fetchSeatsByCoachApi,
  searchTrainsApi,
  type BackendCoach,
  type BackendSeat,
  type BackendStation,
  type SearchTrainItem,
  type SearchTrainsResponse,
} from "@/lib/railway-api";

const TRAIN_TYPE_OPTIONS = [
  "Intercity",
  "Mail",
  "Express",
  "Commuter",
  "Shuttle",
];

const COACH_CLASS_OPTIONS = [
  "AC_B",
  "AC_S",
  "Snigdha",
  "F_Berth",
  "F_Seat",
  "F_Chair",
  "S_Chair",
  "Shovon",
  "Shulov",
];

function TrainInventoryDrawer({ item }: { item: SearchTrainItem }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coaches, setCoaches] = useState<BackendCoach[]>([]);
  const [selectedCoachId, setSelectedCoachId] = useState<string | null>(null);
  const [seatsByCoach, setSeatsByCoach] = useState<
    Record<string, BackendSeat[]>
  >({});
  const [seatsLoading, setSeatsLoading] = useState(false);

  const loadCoachSeats = async (coachId: string) => {
    setSelectedCoachId(coachId);
    if (seatsByCoach[coachId]) return;
    setSeatsLoading(true);
    try {
      const seats = await fetchSeatsByCoachApi(coachId);
      setSeatsByCoach((prev) => ({ ...prev, [coachId]: seats }));
    } catch {
      setSeatsByCoach((prev) => ({ ...prev, [coachId]: [] }));
    } finally {
      setSeatsLoading(false);
    }
  };

  const handleToggle = async () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (!nextOpen || coaches.length > 0) return;

    setLoading(true);
    setError(null);
    try {
      const list = await fetchCoachesByTrainApi(item.train._id);
      setCoaches(list);
      if (list.length > 0) {
        await loadCoachSeats(list[0]._id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load coaches");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-4 border-t border-slate-100 pt-4">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-lg border border-[#087443]/25 bg-[#E9F6EF]/60 px-3.5 py-2 text-xs font-semibold text-[#064E32] transition-colors hover:bg-[#087443] hover:text-white"
      >
        <Armchair className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{open ? t.searchPage.hideCoaches : t.searchPage.viewCoaches}</span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-[#087443]" />
              <span>{t.searchPage.loadingCoaches}</span>
            </div>
          ) : error ? (
            <p className="text-xs text-red-600">{error}</p>
          ) : coaches.length === 0 ? (
            <p className="text-xs text-slate-600">
              {t.searchPage.noCoachesFound}
            </p>
          ) : (
            <div>
              <div className="flex flex-wrap gap-2">
                {coaches.map((coach) => (
                  <button
                    key={coach._id}
                    type="button"
                    onClick={() => void loadCoachSeats(coach._id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      selectedCoachId === coach._id
                        ? "border-[#087443] bg-[#087443] text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:border-[#087443]/40"
                    }`}
                  >
                    {coach.coachCode} • {coach.coachClass} ({coach.totalSeats})
                  </button>
                ))}
              </div>

              {selectedCoachId && (
                <div className="mt-3">
                  {seatsLoading ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>{t.searchPage.loadingCoaches}</span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(seatsByCoach[selectedCoachId] ?? []).map((seat) => (
                        <span
                          key={seat._id}
                          className="rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-medium text-slate-700"
                          title={`${seat.seatType} • ${seat.seatPosition}`}
                        >
                          {seat.seatNumber}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
                <Info className="h-3.5 w-3.5 shrink-0 text-[#087443]" />
                <span>{t.searchPage.staticInventoryNote}</span>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SearchResultsClient() {
  const { lang, t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();

  const fromParam = searchParams.get("from") ?? "";
  const toParam = searchParams.get("to") ?? "";
  const dateParam = searchParams.get("date") ?? getTomorrowDhakaDate();
  const passengersParam = Number(searchParams.get("passengers") ?? "1") || 1;
  const trainTypeParam = searchParams.get("trainType") ?? "";
  const coachClassParam = searchParams.get("coachClass") ?? "";
  const sortByParam =
    (searchParams.get("sortBy") as
      | "departureTime"
      | "arrivalTime"
      | "journeyDuration"
      | null) ?? "departureTime";
  const sortOrderParam =
    (searchParams.get("sortOrder") as "asc" | "desc" | null) ?? "asc";
  const pageParam = Number(searchParams.get("page") ?? "1") || 1;

  // Modify search local form state
  const [stations, setStations] = useState<BackendStation[]>([]);
  const [stationsLoading, setStationsLoading] = useState(true);
  const [showModify, setShowModify] = useState(false);
  const [draftFrom, setDraftFrom] = useState(fromParam);
  const [draftTo, setDraftTo] = useState(toParam);
  const [draftDate, setDraftDate] = useState(dateParam);
  const [draftPassengers, setDraftPassengers] = useState(passengersParam);

  // Results state
  const [results, setResults] = useState<SearchTrainsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchActiveStations(50)
      .then((list) => {
        if (active) setStations(list);
      })
      .catch(() => {
        // Non-blocking for search results if searchParams already contain IDs
      })
      .finally(() => {
        if (active) setStationsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const runSearch = useCallback(async () => {
    if (!fromParam || !toParam || !dateParam) {
      setResults(null);
      return;
    }

    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const data = await searchTrainsApi({
        from: fromParam,
        to: toParam,
        date: dateParam,
        passengers: passengersParam,
        trainType: trainTypeParam || undefined,
        coachClass: coachClassParam || undefined,
        page: pageParam,
        limit: 10,
        sortBy: sortByParam,
        sortOrder: sortOrderParam,
      });
      setResults(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.auth.errors.genericError
      );
      setResults(null);
    } finally {
      setLoading(false);
    }
  }, [
    fromParam,
    toParam,
    dateParam,
    passengersParam,
    trainTypeParam,
    coachClassParam,
    pageParam,
    sortByParam,
    sortOrderParam,
    t.auth.errors.genericError,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void runSearch();
    }, 0);
    return () => clearTimeout(timer);
  }, [runSearch]);

  const updateUrlParams = (updates: Record<string, string | undefined>) => {
    const qs = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) {
        qs.set(key, value);
      } else {
        qs.delete(key);
      }
    }
    router.push(`/search?${qs.toString()}`);
  };

  const handleModifySubmit = () => {
    setShowModify(false);
    const qs = new URLSearchParams({
      from: draftFrom,
      to: draftTo,
      date: draftDate,
      passengers: String(draftPassengers),
    });
    router.push(`/search?${qs.toString()}`);
  };

  const hasDemoItems =
    results?.items.some((item) => item.dataSource === "demo") ?? false;

  return (
    <div>
      {/* Search Header Banner */}
      <div className="bg-[#064E32] py-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E9F6EF] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.searchPage.backToHome}</span>
              </Link>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {t.searchPage.resultsTitle}
              </h1>
              {results?.searchMeta && (
                <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-emerald-100">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    {lang === "en"
                      ? results.searchMeta.from.name
                      : results.searchMeta.from.nameBn}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    {lang === "en"
                      ? results.searchMeta.to.name
                      : results.searchMeta.to.nameBn}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    {results.searchMeta.date} ({results.searchMeta.operatingDay})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4" aria-hidden="true" />
                    {results.searchMeta.passengers}{" "}
                    {results.searchMeta.passengers === 1
                      ? t.search.passengerSingular
                      : t.search.passengerPlural}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowModify((prev) => {
                  const next = !prev;
                  if (next) {
                    setDraftFrom(fromParam);
                    setDraftTo(toParam);
                    setDraftDate(dateParam);
                    setDraftPassengers(passengersParam);
                  }
                  return next;
                });
              }}
              className="inline-flex items-center gap-2 self-start rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20 sm:self-center"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>
                {showModify
                  ? t.searchPage.hideModifySearch
                  : t.searchPage.modifySearch}
              </span>
            </button>
          </div>

          {showModify && (
            <div className="mt-6">
              <TrainSearchForm
                stations={stations}
                stationsLoading={stationsLoading}
                fromId={draftFrom}
                toId={draftTo}
                date={draftDate}
                passengers={draftPassengers}
                onFromChange={setDraftFrom}
                onToChange={setDraftTo}
                onDateChange={setDraftDate}
                onPassengersChange={setDraftPassengers}
                onSwap={() => {
                  setDraftFrom(draftTo);
                  setDraftTo(draftFrom);
                }}
                onSearch={handleModifySubmit}
              />
            </div>
          )}
        </div>
      </div>

      {/* Results Body */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Filter & Sort Controls */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="filter-train-type"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                {t.searchPage.trainTypeLabel}
              </label>
              <select
                id="filter-train-type"
                value={trainTypeParam}
                onChange={(e) =>
                  updateUrlParams({
                    trainType: e.target.value || undefined,
                    page: "1",
                  })
                }
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 focus:border-[#087443] focus:bg-white focus:outline-none"
              >
                <option value="">{t.searchPage.allTypes}</option>
                {TRAIN_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-coach-class"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                {t.searchPage.coachClassLabel}
              </label>
              <select
                id="filter-coach-class"
                value={coachClassParam}
                onChange={(e) =>
                  updateUrlParams({
                    coachClass: e.target.value || undefined,
                    page: "1",
                  })
                }
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 focus:border-[#087443] focus:bg-white focus:outline-none"
              >
                <option value="">{t.searchPage.allClasses}</option>
                {COACH_CLASS_OPTIONS.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="sort-trains"
                className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                {t.searchPage.sortByLabel}
              </label>
              <select
                id="sort-trains"
                value={sortByParam}
                onChange={(e) =>
                  updateUrlParams({
                    sortBy: e.target.value,
                    sortOrder: "asc",
                    page: "1",
                  })
                }
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 focus:border-[#087443] focus:bg-white focus:outline-none"
              >
                <option value="departureTime">
                  {t.searchPage.earliestDeparture}
                </option>
                <option value="arrivalTime">
                  {t.searchPage.earliestArrival}
                </option>
                <option value="journeyDuration">
                  {t.searchPage.shortestDuration}
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Demo Data Transparency Notice */}
        {hasDemoItems && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{t.searchPage.demoNoticeBanner}</span>
          </div>
        )}

        {/* Missing query prompt */}
        {(!fromParam || !toParam) && !loading && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">
              {t.searchPage.selectBothStationsError}
            </p>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="mt-8 space-y-4"
          >
            <div className="flex items-center justify-center gap-2 text-sm font-medium text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin text-[#087443]" />
              <span>{t.searchPage.loadingResults}</span>
            </div>
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div
            role="alert"
            className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => void runSearch()}
              className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700"
            >
              {t.searchPage.retryButton}
            </button>
          </div>
        )}

        {/* Empty Results */}
        {!loading && !error && results && results.items.length === 0 && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <TrainFront className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              {t.searchPage.noTrainsFound}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              {t.searchPage.noTrainsFoundDesc}
            </p>
          </div>
        )}

        {/* Train Result Cards */}
        {!loading && !error && results && results.items.length > 0 && (
          <div className="mt-6 space-y-4">
            {results.items.map((item) => (
              <article
                key={item.scheduleId}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-shadow hover:shadow-md sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  {/* Left: Train Identity & Badges */}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
                        <TrainFront className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h2 className="text-lg font-bold text-slate-900">
                        {lang === "en" ? item.train.name : item.train.nameBn}
                      </h2>
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                        #{item.train.trainNumber}
                      </span>
                      <span className="rounded-full bg-[#E9F6EF] px-2.5 py-0.5 text-xs font-semibold text-[#064E32]">
                        {item.train.trainType}
                      </span>

                      {item.dataSource === "demo" && (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          {t.searchPage.demoDataBadge}
                        </span>
                      )}

                      {item.scheduleVerified ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          {t.searchPage.verifiedSchedule}
                        </span>
                      ) : (
                        <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                          {t.searchPage.unverifiedSchedule}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      {t.searchPage.operatingDaysLabel}:{" "}
                      {item.operatingDays.join(", ")}
                    </p>
                  </div>

                  {/* Center: Departure -> Arrival */}
                  <div className="grid grid-cols-3 items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 lg:min-w-[340px]">
                    <div>
                      <p className="text-lg font-extrabold text-slate-900">
                        {item.departureTime}
                      </p>
                      <p className="text-xs font-medium text-slate-600">
                        {lang === "en"
                          ? item.originStation.name
                          : item.originStation.nameBn}
                      </p>
                    </div>

                    <div className="flex flex-col items-center text-center">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatDurationMinutes(item.journeyDuration, lang)}
                      </span>
                      <div className="my-1 flex w-full items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#087443]" />
                        <span className="h-px flex-1 bg-slate-300" />
                        <ArrowRight className="h-3 w-3 text-[#087443]" />
                      </div>
                      {item.isOvernight && (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          <Moon className="h-2.5 w-2.5" aria-hidden="true" />
                          {t.searchPage.overnightBadge}
                        </span>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-extrabold text-slate-900">
                        {item.arrivalTime}
                      </p>
                      <p className="text-xs font-medium text-slate-600">
                        {lang === "en"
                          ? item.destinationStation.name
                          : item.destinationStation.nameBn}
                      </p>
                    </div>
                  </div>

                  {/* Right: Honest Fare, Availability Status & Book CTA */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 lg:max-w-[240px]">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {t.searchPage.fareLabel}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {item.fare !== null
                        ? `৳${item.fare}`
                        : t.searchPage.fareUnavailable}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-600">
                      {t.searchPage.seatAvailabilityNotice}
                    </p>
                    <Link
                      href={`/book?scheduleId=${encodeURIComponent(
                        item.scheduleId
                      )}&date=${encodeURIComponent(
                        results.searchMeta.date
                      )}&passengers=${results.searchMeta.passengers}`}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#087443] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#064E32]"
                    >
                      <span>{t.booking.selectSeatsAndBook}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {/* Coach Classes & Static Summary */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {item.train.coachClasses.map((cls) => (
                      <span
                        key={cls}
                        className="rounded-md border border-[#087443]/15 bg-[#E9F6EF]/70 px-2.5 py-1 text-xs font-semibold text-[#064E32]"
                      >
                        {cls}
                      </span>
                    ))}
                  </div>

                  {item.coachSummary.coachCount > 0 && (
                    <span className="text-xs font-medium text-slate-600">
                      {t.searchPage.totalSeatsLabel}:{" "}
                      <strong>{item.coachSummary.totalSeats}</strong>
                    </span>
                  )}
                </div>

                <TrainInventoryDrawer item={item} />
              </article>
            ))}

            {/* Pagination */}
            {results.pagination.totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
                <button
                  type="button"
                  disabled={!results.pagination.hasPrevPage}
                  onClick={() =>
                    updateUrlParams({
                      page: String(results.pagination.page - 1),
                    })
                  }
                  className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
                >
                  {t.searchPage.previousPage}
                </button>
                <span className="text-xs font-medium text-slate-600">
                  {t.searchPage.pageLabel} {results.pagination.page} /{" "}
                  {results.pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={!results.pagination.hasNextPage}
                  onClick={() =>
                    updateUrlParams({
                      page: String(results.pagination.page + 1),
                    })
                  }
                  className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
                >
                  {t.searchPage.nextPage}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
