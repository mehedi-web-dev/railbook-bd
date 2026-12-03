"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Search, Pencil, Trash2, Loader2, AlertCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminCreateStationApi,
  adminDeleteStationApi,
  adminListStationsApi,
  adminUpdateStationApi,
  type AdminStation,
} from "@/lib/admin-api";

export default function AdminStationsPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminStation | null>(null);
  const [form, setForm] = useState({
    name: "",
    nameBn: "",
    code: "",
    division: "",
    district: "",
    address: "",
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  const loadStations = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const res = await adminListStationsApi({
        page,
        limit: 15,
        search: search.trim() || undefined,
      });
      setItems(res.items);
      setTotalPages(res.pagination.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setLoading(false);
    }
  }, [page, search, t.auth.errors.genericError]);

  useEffect(() => {
    const timer = setTimeout(() => void loadStations(), 0);
    return () => clearTimeout(timer);
  }, [loadStations]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      nameBn: "",
      code: "",
      division: "",
      district: "",
      address: "",
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (st: AdminStation) => {
    setEditing(st);
    setForm({
      name: st.name,
      nameBn: st.nameBn,
      code: st.code,
      division: st.division,
      district: st.district,
      address: st.address,
      isActive: st.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await adminUpdateStationApi(editing._id, form);
      } else {
        await adminCreateStationApi(form);
      }
      setModalOpen(false);
      await loadStations();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (st: AdminStation) => {
    setError(null);
    try {
      await adminUpdateStationApi(st._id, { isActive: !st.isActive });
      await loadStations();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await adminDeleteStationApi(id);
      await loadStations();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.admin.nav.stations}
          </h1>
          <button
            type="button"
            onClick={openCreate}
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
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder={t.admin.common.searchPlaceholder}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
          >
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
                  <th className="p-3.5 font-semibold">Code</th>
                  <th className="p-3.5 font-semibold">Name (EN / BN)</th>
                  <th className="p-3.5 font-semibold">Division / District</th>
                  <th className="p-3.5 font-semibold">{t.admin.common.status}</th>
                  <th className="p-3.5 text-right font-semibold">
                    {t.admin.common.actions}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((st) => (
                  <tr key={st._id}>
                    <td className="p-3.5 font-mono font-bold text-slate-900">
                      {st.code}
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-slate-900">{st.name}</p>
                      <p className="text-xs text-slate-500">{st.nameBn}</p>
                    </td>
                    <td className="p-3.5 text-slate-600">
                      {st.division} / {st.district}
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(st)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          st.isActive
                            ? "bg-[#E9F6EF] text-[#064E32]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {st.isActive
                          ? t.admin.common.active
                          : t.admin.common.inactive}
                      </button>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(st)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-700 hover:bg-slate-50"
                          aria-label={t.admin.common.edit}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(st._id)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                          aria-label={t.admin.common.delete}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              Prev
            </button>
            <span className="text-xs text-slate-600">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              Next
            </button>
          </div>
        )}

        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form
              onSubmit={handleSave}
              className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-xl"
            >
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? t.admin.common.edit : t.admin.common.addNew} Station
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="English Name"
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
                  placeholder="Station Code (e.g. DA)"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm uppercase"
                />
                <input
                  required
                  placeholder="Division"
                  value={form.division}
                  onChange={(e) =>
                    setForm({ ...form, division: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  placeholder="District"
                  value={form.district}
                  onChange={(e) =>
                    setForm({ ...form, district: e.target.value })
                  }
                  className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  required
                  placeholder="Address"
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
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
                  disabled={saving}
                  className="rounded-xl bg-[#087443] px-4 py-2 text-sm font-semibold text-white hover:bg-[#064E32] disabled:opacity-60"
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
