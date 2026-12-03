"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Search, Pencil, Loader2, AlertCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminCreateTrainApi,
  adminListTrainsApi,
  adminUpdateTrainApi,
  type AdminTrain,
} from "@/lib/admin-api";

export default function AdminTrainsPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminTrain[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTrain | null>(null);
  const [form, setForm] = useState({
    name: "",
    nameBn: "",
    trainNumber: "",
    trainType: "Intercity",
    coachClasses: "Snigdha,S_Chair",
    operatingDays: "Saturday,Sunday,Monday,Tuesday,Wednesday,Thursday,Friday",
    dataSource: "demo" as "demo" | "official_verified",
    isActive: true,
  });

  const loadTrains = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const res = await adminListTrainsApi({
        limit: 50,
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
    const timer = setTimeout(() => void loadTrains(), 0);
    return () => clearTimeout(timer);
  }, [loadTrains]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        name: form.name,
        nameBn: form.nameBn,
        trainNumber: form.trainNumber,
        trainType: form.trainType,
        coachClasses: form.coachClasses.split(",").map((s) => s.trim()),
        operatingDays: form.operatingDays.split(",").map((s) => s.trim()),
        dataSource: form.dataSource,
        lastVerifiedAt:
          form.dataSource === "official_verified"
            ? new Date().toISOString()
            : null,
        isActive: form.isActive,
      };
      if (editing) {
        await adminUpdateTrainApi(editing._id, payload);
      } else {
        await adminCreateTrainApi(payload);
      }
      setModalOpen(false);
      await loadTrains();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.admin.nav.trains}
          </h1>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#087443] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#064E32]"
          >
            <Plus className="h-4 w-4" />
            <span>{t.admin.common.addNew}</span>
          </button>
        </div>

        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.admin.common.searchPlaceholder}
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
                  <th className="p-3.5 font-semibold">Number</th>
                  <th className="p-3.5 font-semibold">Name (EN / BN)</th>
                  <th className="p-3.5 font-semibold">Type & Classes</th>
                  <th className="p-3.5 font-semibold">Data Source</th>
                  <th className="p-3.5 font-semibold">{t.admin.common.status}</th>
                  <th className="p-3.5 text-right font-semibold">
                    {t.admin.common.actions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((tr) => (
                  <tr key={tr._id}>
                    <td className="p-3.5 font-mono font-bold text-slate-900">
                      #{tr.trainNumber}
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-slate-900">{tr.name}</p>
                      <p className="text-xs text-slate-500">{tr.nameBn}</p>
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      <p className="font-semibold text-slate-800">{tr.trainType}</p>
                      <p>{tr.coachClasses.join(", ")}</p>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          tr.dataSource === "official_verified"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {tr.dataSource}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          void adminUpdateTrainApi(tr._id, {
                            isActive: !tr.isActive,
                          }).then(() => loadTrains())
                        }
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          tr.isActive
                            ? "bg-[#E9F6EF] text-[#064E32]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {tr.isActive
                          ? t.admin.common.active
                          : t.admin.common.inactive}
                      </button>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(tr);
                          setForm({
                            name: tr.name,
                            nameBn: tr.nameBn,
                            trainNumber: tr.trainNumber,
                            trainType: tr.trainType,
                            coachClasses: tr.coachClasses.join(","),
                            operatingDays: tr.operatingDays.join(","),
                            dataSource: tr.dataSource,
                            isActive: tr.isActive,
                          });
                          setModalOpen(true);
                        }}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50"
                        aria-label={t.admin.common.edit}
                      >
                        <Pencil className="h-3.5 w-3.5" />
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
                {editing ? t.admin.common.edit : t.admin.common.addNew} Train
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Train Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  placeholder="Bangla Name"
                  value={form.nameBn}
                  onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  placeholder="Train Number"
                  value={form.trainNumber}
                  onChange={(e) =>
                    setForm({ ...form, trainNumber: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <select
                  value={form.trainType}
                  onChange={(e) =>
                    setForm({ ...form, trainType: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                >
                  <option value="Intercity">Intercity</option>
                  <option value="Mail">Mail</option>
                  <option value="Express">Express</option>
                  <option value="Commuter">Commuter</option>
                  <option value="Shuttle">Shuttle</option>
                </select>
                <input
                  required
                  placeholder="Classes (comma separated)"
                  value={form.coachClasses}
                  onChange={(e) =>
                    setForm({ ...form, coachClasses: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm sm:col-span-2"
                />
                <input
                  required
                  placeholder="Operating Days (comma separated)"
                  value={form.operatingDays}
                  onChange={(e) =>
                    setForm({ ...form, operatingDays: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm sm:col-span-2"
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
