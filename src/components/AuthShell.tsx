"use client";

import React from "react";
import { TrainFront } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 text-slate-900">
      <Navbar />
      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
                <TrainFront className="h-6 w-6" aria-hidden="true" />
              </div>
              <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {subtitle}
              </p>
            </div>
            {children}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
