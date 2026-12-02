"use client";

import React from "react";
import { ArrowRight, Clock, MapPin, Train } from "lucide-react";
import { POPULAR_ROUTES } from "@/data/routes";
import { useLanguage } from "@/context/LanguageContext";

interface PopularRoutesProps {
  onSelectRoute: (fromCode: string, toCode: string) => void;
}

export function PopularRoutes({ onSelectRoute }: PopularRoutesProps) {
  const { lang, t } = useLanguage();

  return (
    <section id="routes" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-[#087443]">
            {t.routes.eyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.routes.title}
          </h2>
          <p className="mt-3 text-base text-slate-600">{t.routes.subtitle}</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR_ROUTES.map((route) => (
            <article
              key={route.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#087443]/40 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E9F6EF] px-2.5 py-1 text-xs font-semibold text-[#064E32]">
                    <Train className="h-3.5 w-3.5" aria-hidden="true" />
                    {route.dailyTrains} {t.routes.trainsPerDay}
                  </span>
                  {route.tag && (
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {route.tag[lang]}
                    </span>
                  )}
                </div>

                {/* Departure -> Destination */}
                <div className="mt-4 flex items-center gap-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">
                      {route.fromCode}
                    </p>
                    <h3 className="truncate text-lg font-bold text-slate-900">
                      {route.from[lang]}
                    </h3>
                  </div>

                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#087443]"
                    aria-hidden="true"
                  />

                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500">
                      {route.toCode}
                    </p>
                    <h3 className="truncate text-lg font-bold text-slate-900">
                      {route.to[lang]}
                    </h3>
                  </div>
                </div>

                {/* Meta */}
                <div className="mt-4 flex items-center gap-5 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin
                      className="h-3.5 w-3.5 text-slate-400"
                      aria-hidden="true"
                    />
                    {route.distanceKm} {t.routes.distanceLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock
                      className="h-3.5 w-3.5 text-slate-400"
                      aria-hidden="true"
                    />
                    {route.duration[lang]}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <span className="text-xs text-slate-500">
                    {t.routes.fromFare}{" "}
                  </span>
                  <span className="text-base font-bold text-slate-900">
                    ৳{route.startingFareBdt}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectRoute(route.fromCode, route.toCode)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E9F6EF] px-3.5 py-2 text-xs font-semibold text-[#064E32] transition-colors group-hover:bg-[#087443] group-hover:text-white"
                >
                  <span>{t.routes.selectRoute}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
