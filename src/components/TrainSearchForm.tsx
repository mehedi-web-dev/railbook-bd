"use client";

import React, { useState } from "react";
import {
  MapPin,
  ArrowLeftRight,
  Calendar,
  Users,
  Search,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { STATIONS } from "@/data/stations";
import { useLanguage } from "@/context/LanguageContext";

interface TrainSearchFormProps {
  fromCode: string;
  toCode: string;
  date: string;
  passengers: number;
  onFromChange: (code: string) => void;
  onToChange: (code: string) => void;
  onDateChange: (date: string) => void;
  onPassengersChange: (count: number) => void;
  onSwap: () => void;
  onSearch: () => void;
  searchSubmitted: boolean;
  onClearSearch: () => void;
}

export function TrainSearchForm({
  fromCode,
  toCode,
  date,
  passengers,
  onFromChange,
  onToChange,
  onDateChange,
  onPassengersChange,
  onSwap,
  onSearch,
  searchSubmitted,
  onClearSearch,
}: TrainSearchFormProps) {
  const { lang, t } = useLanguage();
  const [swapping, setSwapping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const todayStr = new Date().toISOString().split("T")[0];

  const handleSwapClick = () => {
    setSwapping(true);
    setError(null);
    onSwap();
    setTimeout(() => setSwapping(false), 220);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromCode === toCode) {
      setError(t.search.sameStationError);
      return;
    }
    setError(null);
    onSearch();
  };

  const formatStationOption = (code: string) => {
    const station = STATIONS.find((s) => s.code === code);
    if (!station) return code;
    return lang === "en"
      ? `${station.name.en} (${station.name.bn})`
      : `${station.name.bn} (${station.name.en})`;
  };

  const fromStation = STATIONS.find((s) => s.code === fromCode);
  const toStation = STATIONS.find((s) => s.code === toCode);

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
            <label
              htmlFor="from-station"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              {t.search.fromLabel}
            </label>
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#087443]"
                aria-hidden="true"
              />
              <select
                id="from-station"
                value={fromCode}
                onChange={(e) => {
                  setError(null);
                  onFromChange(e.target.value);
                }}
                className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-sm font-medium text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
              >
                {STATIONS.map((station) => (
                  <option key={station.code} value={station.code}>
                    {formatStationOption(station.code)}
                  </option>
                ))}
              </select>
            </div>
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
            <label
              htmlFor="to-station"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              {t.search.toLabel}
            </label>
            <div className="relative">
              <MapPin
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#064E32]"
                aria-hidden="true"
              />
              <select
                id="to-station"
                value={toCode}
                onChange={(e) => {
                  setError(null);
                  onToChange(e.target.value);
                }}
                className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-sm font-medium text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
              >
                {STATIONS.map((station) => (
                  <option key={station.code} value={station.code}>
                    {formatStationOption(station.code)}
                  </option>
                ))}
              </select>
            </div>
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
                min={todayStr}
                value={date}
                onChange={(e) => onDateChange(e.target.value)}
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

        {/* Validation Error */}
        {error && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Search Prepared Banner (no fake live availability) */}
        {searchSubmitted && !error && fromStation && toStation && (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#087443]/20 bg-[#E9F6EF] p-3.5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#087443]"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-[#064E32]">
                  {t.search.summaryTitle}: {fromStation.name[lang]} →{" "}
                  {toStation.name[lang]} ({date})
                </p>
                <p className="mt-0.5 text-xs text-slate-700">
                  {t.search.summaryBody}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClearSearch}
              className="shrink-0 self-start rounded-lg border border-[#087443]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#064E32] transition-colors hover:bg-slate-50 sm:self-center"
            >
              {t.search.clearSearch}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
