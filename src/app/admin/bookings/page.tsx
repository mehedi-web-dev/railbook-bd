"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminListBookingsApi,
  type AdminBookingItem,
} from "@/lib/admin-api";

export default function AdminBookingsPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [bookingStatus, setBookingStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");

  const loadBookings = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const res = await adminListBookingsApi({
        limit: 30,
        search: search.trim() || undefined,
        bookingStatus: bookingStatus || undefined,
        paymentStatus: paymentStatus || undefined,
      });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setLoading(false);
    }
  }, [search, bookingStatus, paymentStatus, t.auth.errors.genericError]);

  useEffect(() => {
    const timer = setTimeout(() => void loadBookings(), 0);
    return () => clearTimeout(timer);
  }, [loadBookings]);

  return (
    <AdminLayout>
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {t.admin.nav.bookings}
        </h1>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Booking Ref or User ID"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={bookingStatus}
            onChange={(e) => setBookingStatus(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">All Booking Statuses</option>
            <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="EXPIRED">EXPIRED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">All Payment Statuses</option>
            <option value="UNPAID">UNPAID</option>
            <option value="PAID">PAID</option>
            <option value="FAILED">FAILED</option>
            <option value="REFUNDED">REFUNDED</option>
          </select>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-[#087443]" />
            <span>{t.admin.common.loading}</span>
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-slate-500">{t.admin.common.noRecords}</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-slate-600">
                  <th className="p-3.5 font-semibold">Reference</th>
                  <th className="p-3.5 font-semibold">Train & Journey</th>
                  <th className="p-3.5 font-semibold">Date & Seats</th>
                  <th className="p-3.5 font-semibold">Booking Status</th>
                  <th className="p-3.5 font-semibold">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((b) => (
                  <tr key={b._id}>
                    <td className="p-3.5 font-mono font-bold text-slate-900">
                      {b.bookingReference}
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-slate-800">
                        {b.train?.name ?? "—"} (#{b.train?.trainNumber ?? "?"})
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.departureStation?.code} → {b.arrivalStation?.code}
                      </p>
                    </td>
                    <td className="p-3.5 text-xs text-slate-700">
                      <p>{b.journeyDate}</p>
                      <p className="font-mono">
                        {b.coach?.coachCode} •{" "}
                        {b.passengers.map((p) => p.seatNumber).join(", ")}
                      </p>
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                        {b.bookingStatus}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs font-semibold text-slate-700">
                      {b.paymentStatus}{" "}
                      {b.totalAmount !== null ? `(৳${b.totalAmount})` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
