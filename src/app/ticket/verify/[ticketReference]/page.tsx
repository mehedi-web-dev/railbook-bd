"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  Loader2,
  TrainFront,
  ArrowLeft,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import {
  verifyTicketPublicApi,
  type PublicTicketVerificationResponse,
} from "@/lib/railway-api";

export default function PublicTicketVerifyPage() {
  const { t } = useLanguage();
  const params = useParams<{ ticketReference: string }>();
  const searchParams = useSearchParams();
  const ticketReference = params?.ticketReference ?? "";
  const token = searchParams.get("token") ?? undefined;

  const [loading, setLoading] = useState(true);
  const [result, setResult] =
    useState<PublicTicketVerificationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticketReference) return;
    let active = true;
    const timer = setTimeout(() => {
      verifyTicketPublicApi(ticketReference, token)
        .then((data) => {
          if (active) {
            setResult(data);
            setError(null);
          }
        })
        .catch(() => {
          if (active) {
            setError(t.tickets.verifyUnavailable);
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ticketReference, token, t.tickets.verifyUnavailable]);

  const getStatusBanner = () => {
    if (error || !result) {
      return {
        label: t.tickets.verifyUnavailable,
        classes: "border-amber-200 bg-amber-50 text-amber-900",
        Icon: AlertTriangle,
      };
    }
    if (!result.found || result.ticketStatus === "INVALID") {
      return {
        label: t.tickets.verifyInvalid,
        classes: "border-rose-200 bg-rose-50 text-rose-900",
        Icon: XCircle,
      };
    }
    if (result.ticketStatus === "CANCELLED") {
      return {
        label: t.tickets.verifyCancelled,
        classes: "border-rose-200 bg-rose-50 text-rose-900",
        Icon: XCircle,
      };
    }
    if (
      result.ticketStatus === "REFUNDED" ||
      result.ticketStatus === "REFUND_PENDING"
    ) {
      return {
        label: t.tickets.verifyRefunded,
        classes: "border-amber-200 bg-amber-50 text-amber-900",
        Icon: AlertTriangle,
      };
    }
    if (result.valid) {
      return {
        label: t.tickets.verifyValid,
        classes: "border-emerald-200 bg-emerald-50 text-emerald-900",
        Icon: CheckCircle2,
      };
    }
    return {
      label: t.tickets.verifyInvalid,
      classes: "border-rose-200 bg-rose-50 text-rose-900",
      Icon: XCircle,
    };
  };

  const banner = getStatusBanner();
  const BannerIcon = banner.Icon;

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#086A42] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            RailBook BD
          </Link>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <ShieldCheck className="h-4 w-4 text-[#086A42]" />
            {t.tickets.verifyTitle}
          </span>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-xl font-extrabold text-slate-900">
            {t.tickets.verifyTitle}
          </h1>
          <p className="mt-1 font-mono text-sm text-slate-500">
            {ticketReference.toUpperCase()}
          </p>

          {loading ? (
            <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#086A42]" />
              {t.tickets.loading}
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <div
                className={`flex items-center gap-3 rounded-xl border p-4 ${banner.classes}`}
              >
                <BannerIcon className="h-6 w-6 shrink-0" />
                <div>
                  <p className="font-bold">{banner.label}</p>
                  {result?.message && (
                    <p className="text-xs opacity-90">{result.message}</p>
                  )}
                </div>
              </div>

              {result?.found && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <TrainFront className="h-4 w-4 text-[#086A42]" />
                    <span>
                      {result.train?.name ?? "Unavailable"}{" "}
                      {result.train?.trainNumber
                        ? `(${result.train.trainNumber})`
                        : ""}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs text-slate-600">
                    <div>
                      <span className="block text-slate-400">Route</span>
                      <span className="font-semibold text-slate-800">
                        {result.originStation?.name ?? "Unavailable"} →{" "}
                        {result.destinationStation?.name ?? "Unavailable"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Journey Date</span>
                      <span className="font-semibold text-slate-800">
                        {result.journeyDate ?? "Unavailable"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">
                        Departure Time
                      </span>
                      <span className="font-semibold text-slate-800">
                        {result.departureTime ?? "Unavailable"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">
                        Booking / Ticket Status
                      </span>
                      <span className="font-semibold text-slate-800">
                        {result.bookingStatus} / {result.ticketStatus}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                <p className="font-semibold text-slate-800">
                  {t.tickets.disclaimerLabel}
                </p>
                <p className="mt-1">
                  {result?.disclaimer ??
                    "RailBook BD booking verification. This is not an official Bangladesh Railway verification unless an authorized railway integration is established."}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
