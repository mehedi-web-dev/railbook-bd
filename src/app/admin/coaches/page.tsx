"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Loader2, AlertCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminCreateCoachApi,
  adminListCoachesByTrainApi,
  adminListTrainsApi,
  adminUpdateCoachApi,
  type AdminCoach,
  type AdminTrain,
} from "@/lib/admin-api";

export default function AdminCoachesPage() {
  const { t } = useLanguage();
  const [trains, setTrains] = useState<AdminTrain[]>([]);
  const [selectedTrainId, setSelectedTrainId] = useState("");
  const [coaches, setCoaches] = useState<AdminCoach[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    coachCode: "",
    coachClass: "Snigdha",
    totalSeats: "40",
    rows: "10",
    columns: "4",
  });

  const loadCoaches = useCallback(async (trainId: string) => {
    if (!trainId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminListCoachesByTrainApi(trainId);
      setCoaches(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setLoading(false);
    }
  }, [t.auth.errors.genericError]);

  useEffect(() => {
    let active = true;
    adminListTrainsApi({ limit: 50 })
      .then((res) => {
        if (!active) return;
        setTrains(res.items);
        if (res.items.length > 0) {
          const firstId = res.items[0]._id;
          setSelectedTrainId(firstId);
          void loadCoaches(firstId);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : t.auth.errors.genericError
          );
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [loadCoaches, t.auth.errors.genericError]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminCreateCoachApi({
        train: selectedTrainId,
        coachCode: form.coachCode,
        coachClass: form.coachClass,
        totalSeats: Number(form.totalSeats),
        seatLayout: {
          rows: Number(form.rows),
          columns: Number(form.columns),
          aisleAfterColumn: 2,
        },
        isActive: true,
      });
      setModalOpen(false);
      await loadCoaches(selectedTrainId);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.admin.nav.coaches}
          </h1>
          <div className="flex items-center gap-3">
            <select
              value={selectedTrainId}
              onChange={(e) => {
                setSelectedTrainId(e.target.value);
                void loadCoaches(e.target.value);
              }}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              {trains.map((tr) => (
                <option key={tr._id} value={tr._id}>
                  {tr.name} (#{tr.trainNumber})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedTrainId}
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#087443] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#064E32] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{t.admin.common.addNew}</span>
            </button>
          </div>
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
                  <th className="p-3.5 font-semibold">Coach Code</th>
                  <th className="p-3.5 font-semibold">Class</th>
                  <th className="p-3.5 font-semibold">Total Seats</th>
                  <th className="p-3.5 font-semibold">Layout</th>
                  <th className="p-3.5 font-semibold">{t.admin.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coaches.map((c) => (
                  <tr key={c._id}>
                    <td className="p-3.5 font-mono font-bold text-slate-900">
                      {c.coachCode}
                    </td>
                    <td className="p-3.5 font-medium text-slate-800">
                      {c.coachClass}
                    </td>
                    <td className="p-3.5 text-slate-600">{c.totalSeats}</td>
                    <td className="p-3.5 font-mono text-xs text-slate-600">
                      {c.seatLayout.rows}x{c.seatLayout.columns}
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          void adminUpdateCoachApi(c._id, {
                            isActive: !c.isActive,
                          }).then(() => loadCoaches(selectedTrainId))
                        }
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          c.isActive
                            ? "bg-[#E9F6EF] text-[#064E32]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {c.isActive
                          ? t.admin.common.active
                          : t.admin.common.inactive}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form
              onSubmit={handleSave}
              className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl"
            >
              <h2 className="text-lg font-bold text-slate-900">
                {t.admin.common.addNew} Coach
              </h2>
              <input
                required
                placeholder="Coach Code (e.g. KHA)"
                value={form.coachCode}
                onChange={(e) =>
                  setForm({ ...form, coachCode: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm uppercase"
              />
              <input
                required
                placeholder="Coach Class (e.g. Snigdha)"
                value={form.coachClass}
                onChange={(e) =>
                  setForm({ ...form, coachClass: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  type="number"
                  placeholder="Seats"
                  value={form.totalSeats}
                  onChange={(e) =>
                    setForm({ ...form, totalSeats: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Rows"
                  value={form.rows}
                  onChange={(e) => setForm({ ...form, rows: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Cols"
                  value={form.columns}
                  onChange={(e) =>
                    setForm({ ...form, columns: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
                >
                  {t.admin.common.cancel}
                </button>
                <button
                  type="submit"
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
