"use client";

import React, { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuthGuard } from "@/components/AuthGuard";
import { BookingPageClient } from "@/components/booking/BookingPageClient";

export default function BookPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 text-slate-900">
      <Navbar />
      <main className="flex-1">
        <AuthGuard>
          <Suspense
            fallback={
              <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
              </div>
            }
          >
            <BookingPageClient />
          </Suspense>
        </AuthGuard>
      </main>
      <Footer />
    </div>
  );
}
