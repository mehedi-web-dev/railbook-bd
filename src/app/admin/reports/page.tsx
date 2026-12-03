"use client";

import React, { useEffect, useState } from "react";
import { Loader2, AlertCircle, BarChart3 } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  fetchAdminReportsApi,
  type AdminReportsData,
} from "@/lib/admin-api";

export default function AdminReportsPage() {
  const { t } = useLanguage();
  const [data, setData] = useState<AdminReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAdminReportsApi()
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

  const maxDaily = data
    ? Math.max(1, ...data.dailyTrends.map((d) => d.count))
    : 1;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              {t.admin.nav.reports}
            </h1>
            <p className="text-sm text-slate-600">
              Booking, payment, and verified revenue analytics computed from
              live database records.
            </p>
          </div>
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
        ) : data ? (
          <>
            {/* Revenue & Booking Breakdown */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Confirmed Revenue (Verified PAID)
                </p>
                <p className="mt-2 text-2xl font-extrabold text-[#064E32]">
                  ৳{data.revenueStats.confirmedRevenue}{" "}
                  {data.revenueStats.currency}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Refund-Required Amount
                </p>
                <p className="mt-2 text-2xl font-extrabold text-amber-700">
                  ৳{data.revenueStats.refundRequiredAmount}{" "}
                  {data.revenueStats.currency}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Failed Payment Volume
                </p>
                <p className="mt-2 text-2xl font-extrabold text-red-600">
                  ৳{data.revenueStats.failedAmount}{" "}
                  {data.revenueStats.currency}
                </p>
              </div>
            </div>

            {/* Booking Status Summary */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">
                Booking Status Breakdown
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {Object.entries(data.bookingStats).map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                  >
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      {k}
                    </p>
                    <p className="mt-1 text-xl font-bold text-slate-900">{v}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Daily Booking Trends */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">
                Daily Booking Trends (Asia/Dhaka)
              </h2>
              {data.dailyTrends.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">
                  {t.admin.common.noRecords}
                </p>
              ) : (
                <div className="mt-4 space-y-2">
                  {data.dailyTrends.map((d) => (
                    <div key={d.date} className="flex items-center gap-3">
                      <span className="w-24 font-mono text-xs text-slate-600">
                        {d.date}
                      </span>
                      <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#087443]"
                          style={{
                            width: `${Math.round((d.count / maxDaily) * 100)}%`,
                          }}
                        />
                      </div>
                      <span className="w-10 text-right text-xs font-bold text-slate-800">
                        {d.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Train & Route Popularity */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900">
                  Train Popularity
                </h2>
                <table className="mt-3 w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="py-2 font-semibold">Train</th>
                      <th className="py-2 text-right font-semibold">Bookings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.trainPopularity.map((item) => (
                      <tr key={item._id}>
                        <td className="py-2.5 font-medium text-slate-800">
                          {item.name ?? item._id}{" "}
                          {item.trainNumber ? `(#${item.trainNumber})` : ""}
                        </td>
                        <td className="py-2.5 text-right font-bold text-[#064E32]">
                          {item.bookings}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900">
                  Route Popularity
                </h2>
                <table className="mt-3 w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500">
                      <th className="py-2 font-semibold">Route Code</th>
                      <th className="py-2 text-right font-semibold">Bookings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.routePopularity.map((item) => (
                      <tr key={item._id}>
                        <td className="py-2.5 font-mono font-medium text-slate-800">
                          {item.routeCode ?? item._id}
                        </td>
                        <td className="py-2.5 text-right font-bold text-[#064E32]">
                          {item.bookings}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
