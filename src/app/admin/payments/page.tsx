"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminListPaymentsApi,
  type AdminPaymentItem,
} from "@/lib/admin-api";

export default function AdminPaymentsPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");

  const loadPayments = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const res = await adminListPaymentsApi({
        limit: 30,
        search: search.trim() || undefined,
        paymentStatus: paymentStatus || undefined,
      });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setLoading(false);
    }
  }, [search, paymentStatus, t.auth.errors.genericError]);

  useEffect(() => {
    const timer = setTimeout(() => void loadPayments(), 0);
    return () => clearTimeout(timer);
  }, [loadPayments]);

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.admin.nav.payments}
          </h1>
          <Link
            href="/admin/payment-reconciliation"
            className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            {t.admin.nav.reconciliation}
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Transaction ID or Booking Reference"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">All Payment Statuses</option>
            <option value="PAID">PAID</option>
            <option value="PENDING">PENDING</option>
            <option value="FAILED">FAILED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="REFUND_REQUIRED">REFUND_REQUIRED</option>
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
                  <th className="p-3.5 font-semibold">Transaction ID</th>
                  <th className="p-3.5 font-semibold">Booking Ref</th>
                  <th className="p-3.5 font-semibold">Amount</th>
                  <th className="p-3.5 font-semibold">Status & Validation</th>
                  <th className="p-3.5 font-semibold">Reconciliation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((tx) => (
                  <tr key={tx._id}>
                    <td className="p-3.5 font-mono font-bold text-slate-900">
                      {tx.transactionId}
                    </td>
                    <td className="p-3.5 font-mono text-slate-700">
                      {tx.booking?.bookingReference ?? "—"}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-900">
                      ৳{tx.amount} {tx.currency}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-full bg-[#E9F6EF] px-2.5 py-0.5 text-xs font-semibold text-[#064E32]">
                        {tx.paymentStatus}
                      </span>{" "}
                      <span className="text-xs text-slate-500">
                        ({tx.validationStatus})
                      </span>
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      {tx.latePayment
                        ? `Late (${tx.reconciliationDecision ?? "PENDING"})`
                        : "Normal"}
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
