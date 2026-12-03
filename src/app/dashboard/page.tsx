"use client";

import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuthGuard } from "@/components/AuthGuard";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/70 text-slate-900">
      <Navbar />
      <main className="flex-1">
        <AuthGuard>
          <DashboardClient />
        </AuthGuard>
      </main>
      <Footer />
    </div>
  );
}
