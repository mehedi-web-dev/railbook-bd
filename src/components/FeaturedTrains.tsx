"use client";

import React from "react";
import { TrainFront, Clock, CalendarOff, ArrowRight, Info } from "lucide-react";
import { FEATURED_TRAINS } from "@/data/trains";
import { useLanguage } from "@/context/LanguageContext";

interface FeaturedTrainsProps {
  activeFromCode?: string;
  activeToCode?: string;
  isFiltered?: boolean;
  onResetFilter?: () => void;
}

export function FeaturedTrains({
  activeFromCode,
  activeToCode,
  isFiltered = false,
  onResetFilter,
}: FeaturedTrainsProps) {
  const { lang, t } = useLanguage();

  const matchingTrains =
    isFiltered && activeFromCode && activeToCode
      ? FEATURED_TRAINS.filter(
          (train) =>
            train.fromCode === activeFromCode && train.toCode === activeToCode
        )
      : FEATURED_TRAINS;

  const trainsToShow =
    matchingTrains.length > 0 ? matchingTrains : FEATURED_TRAINS;

  return (
    <section
      id="trains"
      className="border-y border-slate-200/80 bg-slate-50/70 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-[#087443]">
              {t.trains.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {t.trains.title}
            </h2>
            <p className="mt-3 text-base text-slate-600">{t.trains.subtitle}</p>
          </div>

          {isFiltered && matchingTrains.length > 0 && onResetFilter && (
            <button
              type="button"
              onClick={onResetFilter}
              className="self-start rounded-lg border border-[#087443]/30 bg-[#E9F6EF] px-3.5 py-2 text-xs font-semibold text-[#064E32] transition-colors hover:bg-[#087443] hover:text-white sm:self-auto"
            >
              {t.trains.filterReset}
            </button>
          )}
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {trainsToShow.map((train) => (
            <article
              key={train.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#087443]/40 hover:shadow-md"
            >
              <div>
                {/* Header: Train Name & Number */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
                      <TrainFront className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {train.name[lang]}
                      </h3>
                      <p className="text-xs font-medium text-slate-500">
                        {train.route[lang]}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-bold text-slate-700">
                    #{train.number}
                  </span>
                </div>

                {/* Departure & Arrival Timeline */}
                <div className="mt-5 grid grid-cols-3 items-center rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      {t.trains.departure}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {train.departureTime}
                    </p>
                  </div>

                  <div className="flex flex-col items-center text-center">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {train.duration[lang]}
                    </span>
                    <div className="mt-1 flex w-full items-center justify-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#087443]" />
                      <span className="h-px flex-1 bg-slate-300" />
                      <ArrowRight
                        className="h-3 w-3 text-[#087443]"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      {t.trains.arrival}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {train.arrivalTime}
                    </p>
                  </div>
                </div>
              </div>

              {/* Classes & Off Day */}
              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-medium">{t.trains.classesLabel}</span>
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <CalendarOff className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    {t.trains.offDay}:{" "}
                    <strong className="font-semibold text-slate-800">
                      {train.offDay[lang]}
                    </strong>
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {train.classes.map((cls) => (
                    <span
                      key={cls}
                      className="rounded-md border border-[#087443]/15 bg-[#E9F6EF]/70 px-2.5 py-1 text-xs font-semibold text-[#064E32]"
                    >
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Honest static schedule note */}
        <p className="mt-6 flex items-center gap-2 text-xs text-slate-500">
          <Info className="h-4 w-4 shrink-0 text-[#087443]" aria-hidden="true" />
          <span>{t.trains.scheduleNote}</span>
        </p>
      </div>
    </section>
  );
}
