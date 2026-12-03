"use client";

import React, { useState } from "react";
import {
  ArrowLeftRight,
  Calendar,
  Users,
  Search,
  AlertCircle,
} from "lucide-react";
import { StationAutocomplete } from "@/components/StationAutocomplete";
import { useLanguage } from "@/context/LanguageContext";
import { getTodayDhakaDate } from "@/lib/date";
import type { BackendStation } from "@/lib/railway-api";

export interface TrainSearchFormProps {
  stations: BackendStation[];
  stationsLoading?: boolean;
  stationsError?: string | null;
  fromId: string;
  toId: string;
  date: string;
  passengers: number;
  onFromChange: (stationId: string) => void;
  onToChange: (stationId: string) => void;
  onDateChange: (date: string) => void;
  onPassengersChange: (count: number) => void;
  onSwap: () => void;
  onSearch: () => void;
}

export function TrainSearchForm({
  stations,
  stationsLoading = false,
  stationsError = null,
  fromId,
  toId,
  date,
  passengers,
  onFromChange,
  onToChange,
  onDateChange,
  onPassengersChange,
  onSwap,
  onSearch,
}: TrainSearchFormProps) {
  const { lang, t } = useLanguage();
  const [swapping, setSwapping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayDhaka = getTodayDhakaDate();

  const handleSwapClick = () => {
    setSwapping(true);
    setError(null);
    onSwap();
    setTimeout(() => setSwapping(false), 220);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!fromId || !toId) {
      setError(t.searchPage.selectBothStationsError);
      return;
    }

    if (fromId === toId) {
      setError(t.search.sameStationError);
      return;
    }

    if (!date || date < todayDhaka) {
      setError(t.searchPage.pastDateError);
      return;
    }

    if (passengers < 1 || passengers > 4) {
      setError(t.searchPage.invalidPassengerError);
      return;
    }

    setError(null);
    onSearch();
  };

  return (
    <div
      id="search"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-7"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          {t.search.heading}
        </h2>
        <span className="hidden rounded-full bg-[#E9F6EF] px-3 py-1 text-xs font-semibold text-[#064E32] sm:inline-flex">
          {lang === "en" ? "Intercity E-Ticket" : "আন্তঃনগর ই-টিকিট"}
        </span>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
          {/* From Station */}
          <div className="lg:col-span-3">
            <StationAutocomplete
              id="from-station"
              label={t.search.fromLabel}
              placeholder={t.search.fromPlaceholder}
              stations={stations}
              selectedId={fromId}
              loading={stationsLoading}
              iconColorClass="text-[#087443]"
              onSelect={(id) => {
                setError(null);
                onFromChange(id);
              }}
            />
          </div>

          {/* Swap Button */}
          <div className="flex justify-center lg:col-span-1 lg:pb-1">
            <button
              type="button"
              onClick={handleSwapClick}
              aria-label={t.search.swapAria}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-[#087443] shadow-xs transition-all hover:border-[#087443] hover:bg-[#E9F6EF]"
            >
              <ArrowLeftRight
                className={`h-4 w-4 transition-transform duration-200 ${
                  swapping ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* To Station */}
          <div className="lg:col-span-3">
            <StationAutocomplete
              id="to-station"
              label={t.search.toLabel}
              placeholder={t.search.toPlaceholder}
              stations={stations}
              selectedId={toId}
              loading={stationsLoading}
              iconColorClass="text-[#064E32]"
              onSelect={(id) => {
                setError(null);
                onToChange(id);
              }}
            />
          </div>

          {/* Journey Date */}
          <div className="lg:col-span-2">
            <label
              htmlFor="journey-date"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              {t.search.dateLabel}
            </label>
            <div className="relative">
              <Calendar
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="journey-date"
                type="date"
                min={todayDhaka}
                value={date}
                onChange={(e) => {
                  setError(null);
                  onDateChange(e.target.value);
                }}
                required
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm font-medium text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
              />
            </div>
          </div>

          {/* Passengers */}
          <div className="lg:col-span-1">
            <label
              htmlFor="passenger-count"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              {t.search.passengersLabel}
            </label>
            <div className="relative">
              <Users
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                id="passenger-count"
                value={passengers}
                onChange={(e) => onPassengersChange(Number(e.target.value))}
                className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm font-medium text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
              >
                {[1, 2, 3, 4].map((num) => (
                  <option key={num} value={num}>
                    {num}{" "}
                    {num === 1
                      ? t.search.passengerSingular
                      : t.search.passengerPlural}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Submit */}
          <div className="lg:col-span-2">
            <button
              type="submit"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#087443] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#064E32] focus:outline-none focus:ring-2 focus:ring-[#087443] focus:ring-offset-2"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>{t.search.submitButton}</span>
            </button>
          </div>
        </div>

        {/* Validation / Station Load Error */}
        {(error || stationsError) && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error || stationsError}</span>
          </div>
        )}
      </form>
    </div>
  );
}
