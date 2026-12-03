"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  MapPin,
  TrainFront,
  Route,
  CalendarClock,
  TicketCheck,
  CreditCard,
  AlertTriangle,
  Banknote,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  fetchAdminOverviewApi,
  type AdminOverviewData,
} from "@/lib/admin-api";

export default function AdminOverviewPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminOverviewApi()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : t.auth.errors.genericError
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t.auth.errors.genericError]);

  const cards = data
    ? [
        {
          label: "Total Users",
          value: data.totalUsers,
          icon: Users,
          href: "/admin/users",
        },
        {
          label: "Total Stations",
          value: data.totalStations,
          icon: MapPin,
          href: "/admin/stations",
        },
        {
          label: "Active Trains",
          value: data.totalActiveTrains,
          icon: TrainFront,
          href: "/admin/trains",
        },
        {
          label: "Total Routes",
          value: data.totalRoutes,
          icon: Route,
          href: "/admin/routes",
        },
        {
          label: "Total Schedules",
          value: data.totalSchedules,
          icon: CalendarClock,
          href: "/admin/schedules",
        },
        {
          label: "Total Bookings",
          value: data.totalBookings,
          sub: `Confirmed: ${data.confirmedBookings} • Pending: ${data.pendingBookings} • Cancelled: ${data.cancelledBookings}`,
          icon: TicketCheck,
          href: "/admin/bookings",
        },
        {
          label: "Payment Transactions",
          value: data.totalPayments,
          sub: `Paid: ${data.successfulPayments} • Failed: ${data.failedPayments}`,
          icon: CreditCard,
          href: "/admin/payments",
        },
        {
          label: "Refund-Required",
          value: data.refundRequiredPayments,
          icon: AlertTriangle,
          href: "/admin/payment-reconciliation",
        },
        {
          label: "Verified Revenue",
          value: `৳${data.verifiedRevenue} ${data.currency}`,
          icon: Banknote,
          href: "/admin/reports",
        },
      ]
    : [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.admin.nav.overview}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Live database metrics for RailBook BD railway operations, bookings,
            and verified payments.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-12 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-[#087443]" />
            <span>{t.admin.common.loading}</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : !data ? (
          <p className="text-sm text-slate-500">{t.admin.common.noRecords}</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-[#087443]/40 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {card.label}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold text-slate-900">
                    {card.value}
                  </p>
                  {card.sub && (
                    <p className="mt-1.5 text-xs text-slate-600">{card.sub}</p>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
