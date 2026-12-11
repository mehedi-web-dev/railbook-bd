"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Banknote,
  Plus,
  Search,
  Loader2,
  AlertCircle,
  ExternalLink,
  History,
  X,
} from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminApproveFareApi,
  adminCreateFareApi,
  adminCreateFareVersionApi,
  adminExpireFareApi,
  adminListFaresApi,
  adminListStationsApi,
  adminRejectFareApi,
  adminSubmitFareApi,
  type AdminFareItem,
} from "@/lib/admin-api";
import type { BackendStation } from "@/lib/railway-api";

const COACH_CLASS_OPTIONS = [
  "AC_B",
  "AC_S",
  "Snigdha",
  "F_Berth",
  "F_Seat",
  "F_Chair",
  "S_Chair",
  "Shovon",
  "Shulov",
];

export default function AdminFaresPage() {
  const { t } = useLanguage();
  const [fares, setFares] = useState<AdminFareItem[]>([]);
  const [stations, setStations] = useState<BackendStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [historyFare, setHistoryFare] = useState<AdminFareItem | null>(null);

  const [originStation, setOriginStation] = useState("");
  const [destinationStation, setDestinationStation] = useState("");
  const [coachClass, setCoachClass] = useState("Snigdha");
  const [baseFare, setBaseFare] = useState("");
  const [vat, setVat] = useState("0");
  const [serviceCharge, setServiceCharge] = useState("0");
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [sourceDocumentTitle, setSourceDocumentTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [retrievedDate, setRetrievedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const [fareRes, stationRes] = await Promise.all([
        adminListFaresApi({
          limit: 30,
          search: search.trim() || undefined,
          verificationStatus: statusFilter || undefined,
        }),
        adminListStationsApi({ limit: 50 }),
      ]);
      setFares(fareRes.items);
      setStations(stationRes.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.auth.errors.genericError
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, t.auth.errors.genericError]);

  useEffect(() => {
    const timer = setTimeout(() => void loadData(), 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await adminCreateFareApi({
        originStation,
        destinationStation,
        coachClass,
        baseFare: Number(baseFare),
        vat: Number(vat || 0),
        serviceCharge: Number(serviceCharge || 0),
        effectiveFrom,
        sourceDocumentTitle,
        sourceUrl,
        retrievedDate,
        dataSource: "official_verified",
      });
      setShowCreate(false);
      setBaseFare("");
      setSourceDocumentTitle("");
      setSourceUrl("");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.auth.errors.genericError
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.auth.errors.genericError
      );
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <Banknote className="h-6 w-6 text-[#087443]" />
              {t.fares.title}
            </h1>
            <p className="text-sm text-slate-500">{t.fares.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#087443] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E32]"
          >
            <Plus className="h-4 w-4" />
            {t.fares.createDraft}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.admin.common.searchPlaceholder}
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="DRAFT">DRAFT</option>
            <option value="PENDING_REVIEW">PENDING_REVIEW</option>
            <option value="VERIFIED">VERIFIED</option>
            <option value="REJECTED">REJECTED</option>
            <option value="EXPIRED">EXPIRED</option>
          </select>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Route & Class</th>
                <th className="px-4 py-3">Total (BDT)</th>
                <th className="px-4 py-3">{t.fares.sourceEvidence}</th>
                <th className="px-4 py-3">{t.admin.common.status}</th>
                <th className="px-4 py-3">{t.admin.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#087443]" />
                  </td>
                </tr>
              ) : fares.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    {t.fares.noFares}
                  </td>
                </tr>
              ) : (
                fares.map((fare) => (
                  <tr key={fare._id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {fare.originStation?.code} →{" "}
                        {fare.destinationStation?.code} ({fare.coachClass})
                      </p>
                      <p className="text-xs text-slate-500">
                        v{fare.version} •{" "}
                        {new Date(fare.effectiveFrom).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ৳{fare.totalFare} {fare.currency}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="font-medium">{fare.sourceDocumentTitle}</p>
                      <a
                        href={fare.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#087443] hover:underline"
                      >
                        Source <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          fare.verificationStatus === "VERIFIED"
                            ? "bg-[#E9F6EF] text-[#064E32]"
                            : fare.verificationStatus === "REJECTED" ||
                                fare.verificationStatus === "EXPIRED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {fare.verificationStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {(fare.verificationStatus === "DRAFT" ||
                          fare.verificationStatus === "REJECTED") && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleAction(() =>
                                adminSubmitFareApi(fare._id)
                              )
                            }
                            className="font-semibold text-[#087443] hover:underline"
                          >
                            {t.fares.submitReview}
                          </button>
                        )}
                        {fare.verificationStatus === "PENDING_REVIEW" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void handleAction(() =>
                                  adminApproveFareApi(fare._id)
                                )
                              }
                              className="font-semibold text-[#087443] hover:underline"
                            >
                              {t.fares.approve}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const reason = window.prompt(
                                  "Enter rejection reason (min 5 chars):"
                                );
                                if (reason && reason.trim().length >= 5) {
                                  void handleAction(() =>
                                    adminRejectFareApi(fare._id, reason.trim())
                                  );
                                }
                              }}
                              className="font-semibold text-rose-700 hover:underline"
                            >
                              {t.fares.reject}
                            </button>
                          </>
                        )}
                        {fare.verificationStatus === "VERIFIED" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                void handleAction(() =>
                                  adminCreateFareVersionApi(fare._id, {})
                                )
                              }
                              className="font-semibold text-[#087443] hover:underline"
                            >
                              {t.fares.newVersion}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleAction(() =>
                                  adminExpireFareApi(fare._id)
                                )
                              }
                              className="font-semibold text-amber-700 hover:underline"
                            >
                              {t.fares.expire}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setHistoryFare(fare)}
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
                        >
                          <History className="h-3.5 w-3.5" />
                          {t.fares.viewHistory}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleCreateDraft}
            className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-lg font-bold text-slate-900">
                {t.fares.createDraft}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <select
                required
                value={originStation}
                onChange={(e) => setOriginStation(e.target.value)}
                className="h-10 rounded-xl border border-slate-200 px-3"
              >
                <option value="">Origin Station</option>
                {stations.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              <select
                required
                value={destinationStation}
                onChange={(e) => setDestinationStation(e.target.value)}
                className="h-10 rounded-xl border border-slate-200 px-3"
              >
                <option value="">Destination Station</option>
                {stations.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              <select
                value={coachClass}
                onChange={(e) => setCoachClass(e.target.value)}
                className="h-10 rounded-xl border border-slate-200 px-3"
              >
                {COACH_CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="date"
                required
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                className="h-10 rounded-xl border border-slate-200 px-3"
              />
              <input
                type="number"
                min="1"
                required
                value={baseFare}
                onChange={(e) => setBaseFare(e.target.value)}
                placeholder="Base Fare (BDT)"
                className="h-10 rounded-xl border border-slate-200 px-3"
              />
              <input
                type="number"
                min="0"
                value={vat}
                onChange={(e) => setVat(e.target.value)}
                placeholder="VAT (BDT)"
                className="h-10 rounded-xl border border-slate-200 px-3"
              />
              <input
                type="number"
                min="0"
                value={serviceCharge}
                onChange={(e) => setServiceCharge(e.target.value)}
                placeholder="Service Charge (BDT)"
                className="h-10 rounded-xl border border-slate-200 px-3"
              />
              <input
                type="date"
                required
                value={retrievedDate}
                onChange={(e) => setRetrievedDate(e.target.value)}
                className="h-10 rounded-xl border border-slate-200 px-3"
              />
            </div>
            <input
              type="text"
              required
              value={sourceDocumentTitle}
              onChange={(e) => setSourceDocumentTitle(e.target.value)}
              placeholder="Official Source Document Title"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="url"
              required
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://railway.gov.bd/..."
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                {t.admin.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#087443] px-4 py-2 text-xs font-semibold text-white hover:bg-[#064E32] disabled:opacity-50"
              >
                {t.admin.common.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {historyFare && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-slate-900">
                {t.fares.viewHistory} (v{historyFare.version})
              </h3>
              <button
                type="button"
                onClick={() => setHistoryFare(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ul className="max-h-72 space-y-2 overflow-y-auto text-xs">
              {historyFare.history.map((entry, idx) => (
                <li
                  key={`${entry.action}-${idx}`}
                  className="rounded-lg border border-slate-100 bg-slate-50 p-2.5"
                >
                  <p className="font-semibold text-slate-900">
                    {entry.action} → {entry.newStatus}
                  </p>
                  {entry.note && (
                    <p className="text-slate-600">Note: {entry.note}</p>
                  )}
                  <p className="text-slate-400">
                    {entry.actorEmail ?? entry.actorId} •{" "}
                    {new Date(entry.timestamp).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
