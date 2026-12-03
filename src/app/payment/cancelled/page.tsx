"use client";

import React, { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuthGuard } from "@/components/AuthGuard";
import { PaymentResultClient } from "@/components/payment/PaymentResultClient";

export default function PaymentCancelledPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 text-slate-900">
      <Navbar />
      <main className="flex-1">
        <AuthGuard>
          <Suspense
            fallback={
              <div className="mx-auto max-w-2xl px-4 py-12">
                <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
              </div>
            }
          >
            <PaymentResultClient variant="cancelled" />
          </Suspense>
        </AuthGuard>
      </main>
      <Footer />
    </div>
  );
}
