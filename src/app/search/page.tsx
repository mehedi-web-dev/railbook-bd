"use client";

import React, { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SearchResultsClient } from "@/components/search/SearchResultsClient";

export default function SearchPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 text-slate-900">
      <Navbar />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
              <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
            </div>
          }
        >
          <SearchResultsClient />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
