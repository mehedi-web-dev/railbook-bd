"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Search, Loader2, AlertCircle, Eye } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminGetUserDetailsApi,
  adminListUsersApi,
  type AdminBookingItem,
  type AdminPaymentItem,
  type AdminUserItem,
} from "@/lib/admin-api";

export default function AdminUsersPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminUserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<{
    user: AdminUserItem;
    bookings: AdminBookingItem[];
    payments: AdminPaymentItem[];
  } | null>(null);

  const loadUsers = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const res = await adminListUsersApi({
        limit: 30,
        search: search.trim() || undefined,
      });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setLoading(false);
    }
  }, [search, t.auth.errors.genericError]);

  useEffect(() => {
    const timer = setTimeout(() => void loadUsers(), 0);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleViewUser = async (userId: string) => {
    setError(null);
    try {
      const res = await adminGetUserDetailsApi(userId);
      setDetail(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <h1 className="text-2xl font-extrabold text-slate-900">
          {t.admin.nav.users}
        </h1>

        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
          />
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
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-slate-600">
                  <th className="p-3.5 font-semibold">Name</th>
                  <th className="p-3.5 font-semibold">Email</th>
                  <th className="p-3.5 font-semibold">Role</th>
                  <th className="p-3.5 font-semibold">{t.admin.common.status}</th>
                  <th className="p-3.5 text-right font-semibold">
                    {t.admin.common.actions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((u) => {
                  const uid = String(u.id ?? u._id);
                  return (
                    <tr key={uid}>
                      <td className="p-3.5 font-semibold text-slate-900">
                        {u.name}
                      </td>
                      <td className="p-3.5 text-slate-600">{u.email}</td>
                      <td className="p-3.5">
                        <span className="rounded-full bg-[#E9F6EF] px-2.5 py-0.5 text-xs font-semibold text-[#064E32]">
                          {u.role ?? "user"}
                        </span>
                      </td>
                      <td className="p-3.5 text-xs text-slate-600">
                        {u.banned ? "Suspended" : "Active"}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => void handleViewUser(uid)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {detail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="text-lg font-bold text-slate-900">
                {detail.user.name} ({detail.user.email})
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Role: {detail.user.role ?? "user"} • Bookings:{" "}
                {detail.bookings.length} • Payments: {detail.payments.length}
              </p>

              <div className="mt-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-800">
                  Recent Bookings
                </h3>
                {detail.bookings.length === 0 ? (
                  <p className="text-xs text-slate-500">No bookings</p>
                ) : (
                  detail.bookings.map((b) => (
                    <div
                      key={b._id}
                      className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs"
                    >
                      <span className="font-mono font-bold">
                        {b.bookingReference}
                      </span>{" "}
                      • {b.journeyDate} • {b.bookingStatus}
                    </div>
                  ))
                )}
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setDetail(null)}
                  className="rounded-xl bg-[#087443] px-4 py-2 text-sm font-semibold text-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
