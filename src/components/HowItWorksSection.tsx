"use client";

import React from "react";
import { Search, Armchair, UserCheck, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const STEP_ICONS = [Search, Armchair, UserCheck, CheckCircle2];

export function HowItWorksSection() {
  const { t } = useLanguage();

  return (
    <section
      id="how-it-works"
      className="border-y border-slate-200/80 bg-[#E9F6EF]/45 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#087443]">
            {t.howItWorks.eyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.howItWorks.title}
          </h2>
          <p className="mt-3 text-base text-slate-600">
            {t.howItWorks.subtitle}
          </p>
        </div>

        <div className="relative mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.howItWorks.steps.map((step, idx) => {
            const Icon = STEP_ICONS[idx] ?? Search;
            return (
              <div
                key={step.step}
                className="relative flex flex-col rounded-2xl border border-[#087443]/15 bg-white p-6 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#087443] text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-[#087443]/20">
                    {step.step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
