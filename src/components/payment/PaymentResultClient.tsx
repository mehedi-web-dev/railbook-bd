"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import {
  fetchPaymentStatusApi,
  type PaymentTransactionItem,
} from "@/lib/railway-api";

export type PaymentViewVariant = "success" | "failed" | "cancelled" | "pending";

export function PaymentResultClient({
  variant,
}: {
  variant: PaymentViewVariant;
}) {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const tranId = searchParams.get("tranId") ?? "";

  const [tx, setTx] = useState<PaymentTransactionItem | null>(null);
  const [loading, setLoading] = useState(Boolean(tranId));
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    if (!tranId) return;
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPaymentStatusApi(tranId);
      setTx(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setLoading(false);
    }
  }, [tranId, t.auth.errors.genericError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStatus();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadStatus]);

  // Never display fake success unless backend confirms PAID & VALIDATED
  const isVerifiedPaid =
    tx?.paymentStatus === "PAID" && tx?.validationStatus === "VALIDATED";
  const isLatePayment = tx?.paymentStatus === "REFUND_REQUIRED" || tx?.latePayment;

  const title = isVerifiedPaid
    ? t.payment.successTitle
    : isLatePayment || variant === "pending"
      ? t.payment.pendingTitle
      : variant === "cancelled"
        ? t.payment.cancelledTitle
        : variant === "failed"
          ? t.payment.failedTitle
          : t.payment.pendingTitle;

  const subtitle = isVerifiedPaid
    ? t.payment.successSubtitle
    : isLatePayment
      ? t.payment.latePaymentNotice
      : variant === "cancelled"
        ? t.payment.cancelledSubtitle
        : variant === "failed"
          ? t.payment.failedSubtitle
          : t.payment.pendingSubtitle;

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-8">
            <Loader2 className="h-8 w-8 animate-spin text-[#087443]" />
            <p className="text-sm font-medium text-slate-600">
              {t.payment.verifyingPayment}
            </p>
          </div>
        ) : (
          <>
            <div className="text-center">
              <div
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                  isVerifiedPaid
                    ? "bg-[#E9F6EF] text-[#087443]"
                    : isLatePayment || variant === "pending"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-red-50 text-red-600"
                }`}
              >
                {isVerifiedPaid ? (
                  <CheckCircle2 className="h-8 w-8" />
                ) : isLatePayment || variant === "pending" ? (
                  <Clock className="h-8 w-8" />
                ) : variant === "cancelled" ? (
                  <AlertTriangle className="h-8 w-8" />
                ) : (
                  <XCircle className="h-8 w-8" />
                )}
              </div>

              <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {subtitle}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            {tx && (
              <dl className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">
                    {t.payment.transactionId}
                  </dt>
                  <dd className="mt-1 font-mono text-sm font-bold text-slate-900">
                    {tx.transactionId}
                  </dd>
                </div>
                {tx.booking && (
                  <div>
                    <dt className="text-xs font-semibold uppercase text-slate-500">
                      {t.booking.bookingReference}
                    </dt>
                    <dd className="mt-1 font-mono text-sm font-bold text-slate-900">
                      {tx.booking.bookingReference} ({tx.booking.bookingStatus})
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">
                    {t.payment.amountLabel}
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-slate-900">
                    ৳{tx.amount} {tx.currency}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase text-slate-500">
                    {t.booking.statusLabel}
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-[#064E32]">
                    {tx.paymentStatus} ({tx.validationStatus})
                  </dd>
                </div>
              </dl>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {tranId && (
                <button
                  type="button"
                  onClick={() => void loadStatus()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>{t.payment.refreshStatus}</span>
                </button>
              )}
              <Link
                href="/dashboard"
                className="rounded-xl bg-[#087443] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#064E32]"
              >
                {t.auth.myDashboard}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
