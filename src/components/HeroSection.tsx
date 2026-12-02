"use client";

import React from "react";
import { TrainFront, ShieldCheck, Clock, Ticket } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { TrainSearchForm } from "@/components/TrainSearchForm";

interface HeroSectionProps {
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

export function HeroSection(props: HeroSectionProps) {
  const { t } = useLanguage();

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-[#064E32] pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pb-24 lg:pt-20"
    >
      {/* Subtle architectural railway track & grid SVG background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
      >
        <svg
          className="h-full w-full"
          xmlns="http://www.w3.org/2000/svg"
          width="100%"
          height="100%"
        >
          <defs>
            <pattern
              id="rail-grid"
              width="48"
              height="48"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 48 0 L 0 0 0 48"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#rail-grid)" />
        </svg>
      </div>

      {/* Decorative railway track silhouette on right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-8 hidden opacity-10 lg:block"
      >
        <svg
          width="480"
          height="320"
          viewBox="0 0 480 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M40 280L220 40M140 280L320 40M240 280L420 40"
            stroke="#E9F6EF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M65 245H315M95 205H345M125 165H375M155 125H405M185 85H435"
            stroke="#E9F6EF"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#E9F6EF]">
            <TrainFront className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.hero.badge}</span>
          </div>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
            {t.hero.title}{" "}
            <span className="text-[#E9F6EF]">{t.hero.titleAccent}</span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
            {t.hero.subtitle}
          </p>

          {/* Compact Trust Highlights */}
          <div className="mt-7 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/10 pt-6">
            <div className="flex items-center gap-2.5 text-sm text-emerald-50">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#E9F6EF]">
                <TrainFront className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold leading-none">{t.hero.stat1Value}</p>
                <p className="mt-0.5 text-xs text-emerald-200/80">
                  {t.hero.stat1Label}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-sm text-emerald-50">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#E9F6EF]">
                <Ticket className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold leading-none">{t.hero.stat2Value}</p>
                <p className="mt-0.5 text-xs text-emerald-200/80">
                  {t.hero.stat2Label}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-sm text-emerald-50">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#E9F6EF]">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold leading-none">{t.hero.stat3Value}</p>
                <p className="mt-0.5 text-xs text-emerald-200/80">
                  {t.hero.stat3Label}
                </p>
              </div>
            </div>

            <div className="hidden items-center gap-2 text-xs font-medium text-emerald-200/90 sm:flex">
              <ShieldCheck className="h-4 w-4 text-[#E9F6EF]" aria-hidden="true" />
              <span>RailBook BD</span>
            </div>
          </div>
        </div>

        {/* Integrated Train Search Form */}
        <div className="mt-9">
          <TrainSearchForm {...props} />
        </div>
      </div>
    </section>
  );
}
