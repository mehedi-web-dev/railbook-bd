"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Loader2, AlertCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminCreateRouteApi,
  adminListRoutesApi,
  adminListStationsApi,
  adminListTrainsApi,
  adminUpdateRouteApi,
  type AdminRoute,
  type AdminStation,
  type AdminTrain,
} from "@/lib/admin-api";

export default function AdminRoutesPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminRoute[]>([]);
  const [trains, setTrains] = useState<AdminTrain[]>([]);
  const [stations, setStations] = useState<AdminStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    train: "",
    originStation: "",
    destinationStation: "",
    distance: "320",
    estimatedDuration: "300",
    routeCode: "",
    isActive: true,
  });

  const loadData = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const [rRes, tRes, sRes] = await Promise.all([
        adminListRoutesApi({ limit: 50 }),
        adminListTrainsApi({ limit: 50 }),
        adminListStationsApi({ limit: 50 }),
      ]);
      setItems(rRes.items);
      setTrains(tRes.items);
      setStations(sRes.items);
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
      await adminCreateRouteApi({
        train: form.train,
        originStation: form.originStation,
        destinationStation: form.destinationStation,
        distance: Number(form.distance),
        estimatedDuration: Number(form.estimatedDuration),
        routeCode: form.routeCode,
        isActive: form.isActive,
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
            {t.admin.nav.routes}
          </h1>
          <button
            type="button"
            onClick={() => {
              setForm({
                train: trains[0]?._id ?? "",
                originStation: stations[0]?._id ?? "",
                destinationStation: stations[1]?._id ?? "",
                distance: "320",
                estimatedDuration: "300",
                routeCode: "",
                isActive: true,
              });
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
                  <th className="p-3.5 font-semibold">Route Code</th>
                  <th className="p-3.5 font-semibold">Train</th>
                  <th className="p-3.5 font-semibold">Origin → Destination</th>
                  <th className="p-3.5 font-semibold">Distance / Est.</th>
                  <th className="p-3.5 font-semibold">{t.admin.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((rt) => {
                  const trainObj =
                    typeof rt.train === "object" ? rt.train : null;
                  const orig =
                    typeof rt.originStation === "object"
                      ? rt.originStation
                      : null;
                  const dest =
                    typeof rt.destinationStation === "object"
                      ? rt.destinationStation
                      : null;
                  return (
                    <tr key={rt._id}>
                      <td className="p-3.5 font-mono font-bold text-slate-900">
                        {rt.routeCode}
                      </td>
                      <td className="p-3.5 text-slate-700">
                        {trainObj
                          ? `${trainObj.name} (#${trainObj.trainNumber})`
                          : String(rt.train)}
                      </td>
                      <td className="p-3.5 font-medium text-slate-800">
                        {orig?.code ?? "?"} → {dest?.code ?? "?"}
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {rt.distance} km • {rt.estimatedDuration} min
                      </td>
                      <td className="p-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            void adminUpdateRouteApi(rt._id, {
                              isActive: !rt.isActive,
                            }).then(() => loadData())
                          }
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            rt.isActive
                              ? "bg-[#E9F6EF] text-[#064E32]"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {rt.isActive
                            ? t.admin.common.active
                            : t.admin.common.inactive}
                        </button>
                      </td>
                    </tr>
                  );
                })}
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
                {t.admin.common.addNew} Route
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  required
                  value={form.train}
                  onChange={(e) => setForm({ ...form, train: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm sm:col-span-2"
                >
                  {trains.map((tr) => (
                    <option key={tr._id} value={tr._id}>
                      {tr.name} (#{tr.trainNumber})
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={form.originStation}
                  onChange={(e) =>
                    setForm({ ...form, originStation: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                >
                  {stations.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={form.destinationStation}
                  onChange={(e) =>
                    setForm({ ...form, destinationStation: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                >
                  {stations.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Route Code (e.g. DA-CGP-701)"
                  value={form.routeCode}
                  onChange={(e) =>
                    setForm({ ...form, routeCode: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm uppercase sm:col-span-2"
                />
                <input
                  required
                  type="number"
                  placeholder="Distance (km)"
                  value={form.distance}
                  onChange={(e) =>
                    setForm({ ...form, distance: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Est. Duration (min)"
                  value={form.estimatedDuration}
                  onChange={(e) =>
                    setForm({ ...form, estimatedDuration: e.target.value })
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
