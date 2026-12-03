"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Loader2, AlertCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminCreateScheduleApi,
  adminListRoutesApi,
  adminListSchedulesApi,
  adminListStationsApi,
  adminListTrainsApi,
  adminUpdateScheduleApi,
  type AdminRoute,
  type AdminSchedule,
  type AdminStation,
  type AdminTrain,
} from "@/lib/admin-api";

export default function AdminSchedulesPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminSchedule[]>([]);
  const [trains, setTrains] = useState<AdminTrain[]>([]);
  const [routes, setRoutes] = useState<AdminRoute[]>([]);
  const [stations, setStations] = useState<AdminStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    train: "",
    route: "",
    departureStation: "",
    arrivalStation: "",
    departureTime: "07:00",
    arrivalTime: "12:00",
    journeyDuration: "300",
    operatingDays: "Saturday,Sunday,Monday,Tuesday,Wednesday,Thursday,Friday",
    effectiveFrom: "2026-01-01",
    dataSource: "demo" as "demo" | "official_verified",
  });

  const loadData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const [sRes, tRes, rRes, stRes] = await Promise.all([
        adminListSchedulesApi({ limit: 50 }),
        adminListTrainsApi({ limit: 50 }),
        adminListRoutesApi({ limit: 50 }),
        adminListStationsApi({ limit: 50 }),
      ]);
      setItems(sRes.items);
      setTrains(tRes.items);
      setRoutes(rRes.items);
      setStations(stRes.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setLoading(false);
    }
  }, [t.auth.errors.genericError]);

  useEffect(() => {
    const timer = setTimeout(() => void loadData(), 0);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminCreateScheduleApi({
        train: form.train,
        route: form.route,
        departureStation: form.departureStation,
        arrivalStation: form.arrivalStation,
        departureTime: form.departureTime,
        arrivalTime: form.arrivalTime,
        journeyDuration: Number(form.journeyDuration),
        operatingDays: form.operatingDays.split(",").map((d) => d.trim()),
        effectiveFrom: form.effectiveFrom,
        dataSource: form.dataSource,
        lastVerifiedAt:
          form.dataSource === "official_verified"
            ? new Date().toISOString()
            : null,
        isActive: true,
      });
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.admin.nav.schedules}
          </h1>
          <button
            type="button"
            onClick={() => {
              setForm((prev) => ({
                ...prev,
                train: trains[0]?._id ?? "",
                route: routes[0]?._id ?? "",
                departureStation: stations[0]?._id ?? "",
                arrivalStation: stations[1]?._id ?? "",
              }));
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#087443] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#064E32]"
          >
            <Plus className="h-4 w-4" />
            <span>{t.admin.common.addNew}</span>
          </button>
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
                  <th className="p-3.5 font-semibold">Train</th>
                  <th className="p-3.5 font-semibold">Route</th>
                  <th className="p-3.5 font-semibold">Timings</th>
                  <th className="p-3.5 font-semibold">Source</th>
                  <th className="p-3.5 font-semibold">{t.admin.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((sc) => (
                  <tr key={sc._id}>
                    <td className="p-3.5 font-semibold text-slate-900">
                      {sc.train?.name} (#{sc.train?.trainNumber})
                    </td>
                    <td className="p-3.5 text-slate-700">
                      {sc.departureStation?.code} → {sc.arrivalStation?.code} (
                      {sc.route?.routeCode})
                    </td>
                    <td className="p-3.5 font-mono text-xs text-slate-800">
                      {sc.departureTime} → {sc.arrivalTime} ({sc.journeyDuration}{" "}
                      m)
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          sc.dataSource === "official_verified"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {sc.dataSource}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          void adminUpdateScheduleApi(sc._id, {
                            isActive: !sc.isActive,
                          }).then(() => loadData())
                        }
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          sc.isActive
                            ? "bg-[#E9F6EF] text-[#064E32]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {sc.isActive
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
              className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-xl"
            >
              <h2 className="text-lg font-bold text-slate-900">
                {t.admin.common.addNew} Schedule
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={form.train}
                  onChange={(e) => setForm({ ...form, train: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                >
                  {trains.map((tr) => (
                    <option key={tr._id} value={tr._id}>
                      {tr.name} (#{tr.trainNumber})
                    </option>
                  ))}
                </select>
                <select
                  value={form.route}
                  onChange={(e) => setForm({ ...form, route: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                >
                  {routes.map((rt) => (
                    <option key={rt._id} value={rt._id}>
                      {rt.routeCode}
                    </option>
                  ))}
                </select>
                <select
                  value={form.departureStation}
                  onChange={(e) =>
                    setForm({ ...form, departureStation: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                >
                  {stations.map((s) => (
                    <option key={s._id} value={s._id}>
                      From: {s.name}
                    </option>
                  ))}
                </select>
                <select
                  value={form.arrivalStation}
                  onChange={(e) =>
                    setForm({ ...form, arrivalStation: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                >
                  {stations.map((s) => (
                    <option key={s._id} value={s._id}>
                      To: {s.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Departure HH:mm"
                  value={form.departureTime}
                  onChange={(e) =>
                    setForm({ ...form, departureTime: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  placeholder="Arrival HH:mm"
                  value={form.arrivalTime}
                  onChange={(e) =>
                    setForm({ ...form, arrivalTime: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Duration (min)"
                  value={form.journeyDuration}
                  onChange={(e) =>
                    setForm({ ...form, journeyDuration: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  type="date"
                  value={form.effectiveFrom}
                  onChange={(e) =>
                    setForm({ ...form, effectiveFrom: e.target.value })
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
