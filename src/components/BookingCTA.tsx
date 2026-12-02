"use client";

import React from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export function BookingCTA() {
  const { t } = useLanguage();

  return (
    <section className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#064E32] px-6 py-12 text-center shadow-lg sm:px-12 sm:py-16">
          {/* Subtle decorative ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full border border-white/10"
          />

          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              {t.cta.title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              {t.cta.subtitle}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <a
                href="#search"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#064E32] shadow-sm transition-colors hover:bg-[#E9F6EF] sm:w-auto"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{t.cta.primaryButton}</span>
              </a>
              <a
                href="#routes"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/20 sm:w-auto"
              >
                <span>{t.cta.secondaryButton}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
