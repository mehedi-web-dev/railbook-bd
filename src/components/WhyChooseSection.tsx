"use client";

import React from "react";
import { TicketCheck, ShieldCheck, MapPinned, Smartphone } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const ICONS = [TicketCheck, ShieldCheck, MapPinned, Smartphone];

export function WhyChooseSection() {
  const { t } = useLanguage();

  return (
    <section id="about" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#087443]">
            {t.whyChoose.eyebrow}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.whyChoose.title}
          </h2>
          <p className="mt-3 text-base text-slate-600">
            {t.whyChoose.subtitle}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.whyChoose.items.map((item, idx) => {
            const Icon = ICONS[idx] ?? TicketCheck;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#087443]/35 hover:shadow-md"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
