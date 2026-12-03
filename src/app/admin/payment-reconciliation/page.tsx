"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminListReconciliationApi,
  adminRecordReconciliationApi,
  type AdminPaymentItem,
} from "@/lib/admin-api";

export default function AdminReconciliationPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<AdminPaymentItem | null>(null);
  const [decision, setDecision] = useState<
    "MANUAL_REFUND_INITIATED" | "MANUAL_REFUND_COMPLETED" | "RESOLVED_NO_REFUND"
  >("MANUAL_REFUND_INITIATED");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const loadQueue = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const res = await adminListReconciliationApi();
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setLoading(false);
    }
  }, [t.auth.errors.genericError]);

  useEffect(() => {
    const timer = setTimeout(() => void loadQueue(), 0);
    return () => clearTimeout(timer);
  }, [loadQueue]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTx) return;
    setSaving(true);
    setError(null);
    try {
      await adminRecordReconciliationApi(selectedTx.transactionId, {
        decision,
        note,
      });
      setSelectedTx(null);
      setNote("");
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.admin.nav.reconciliation}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manual refund & reconciliation tracking for late verified payments
            after seat hold expiry.
          </p>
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
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            <CheckCircle2 className="h-5 w-5 text-[#087443]" />
            <span>No late payments currently require reconciliation.</span>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((tx) => (
              <div
                key={tx._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-white p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-mono text-sm font-bold text-slate-900">
                    {tx.transactionId} • ৳{tx.amount} {tx.currency}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Booking: {tx.booking?.bookingReference ?? "—"} (
                    {tx.booking?.bookingStatus ?? "?"}) • Validation:{" "}
                    {tx.validationStatus} • Seat statuses:{" "}
                    {tx.originalSeatStatuses?.join(", ") || "N/A"}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-amber-800">
                    Decision: {tx.reconciliationDecision ?? "PENDING"}
                    {tx.reconciliationNote ? ` — ${tx.reconciliationNote}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTx(tx)}
                  className="shrink-0 rounded-xl bg-[#087443] px-4 py-2 text-xs font-semibold text-white hover:bg-[#064E32]"
                >
                  Record Decision
                </button>
              </div>
            ))}
          </div>
        )}

        {selectedTx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl"
            >
              <h2 className="text-lg font-bold text-slate-900">
                Reconcile {selectedTx.transactionId}
              </h2>
              <select
                value={decision}
                onChange={(e) => setDecision(e.target.value as typeof decision)}
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
              >
                <option value="MANUAL_REFUND_INITIATED">
                  MANUAL_REFUND_INITIATED
                </option>
                <option value="MANUAL_REFUND_COMPLETED">
                  MANUAL_REFUND_COMPLETED
                </option>
                <option value="RESOLVED_NO_REFUND">RESOLVED_NO_REFUND</option>
              </select>
              <textarea
                required
                rows={3}
                placeholder="Audit note explaining manual refund/reconciliation action..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-3 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
                >
                  {t.admin.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#087443] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E32]"
                >
                  {t.admin.common.save}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
