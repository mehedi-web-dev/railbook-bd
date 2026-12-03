"use client";

import React, { useEffect, useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminListAuditLogsApi,
  type AdminAuditLogItem,
} from "@/lib/admin-api";

export default function AdminAuditLogsPage() {
  const { t } = useLanguage();
  const [items, setItems] = useState<AdminAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [entityFilter, setEntityFilter] = useState("");

  useEffect(() => {
    let active = true;
    adminListAuditLogsApi({
      limit: 50,
      targetEntity: entityFilter || undefined,
    })
      .then((res) => {
        if (active) setItems(res.items);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : t.auth.errors.genericError
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [entityFilter, t.auth.errors.genericError]);

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.admin.nav.auditLogs}
          </h1>
          <select
            value={entityFilter}
            onChange={(e) => {
              setLoading(true);
              setEntityFilter(e.target.value);
            }}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">All Entities</option>
            <option value="Station">Station</option>
            <option value="Train">Train</option>
            <option value="Route">Route</option>
            <option value="Schedule">Schedule</option>
            <option value="Coach">Coach</option>
            <option value="Seat">Seat</option>
            <option value="PaymentTransaction">PaymentTransaction</option>
          </select>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-600">
            <Loader2 className="h-5 w-5 animate-spin text-[#087443]" />
            <span>{t.admin.common.loading}</span>
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-slate-500">{t.admin.common.noRecords}</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-slate-600">
                  <th className="p-3.5 font-semibold">Timestamp</th>
                  <th className="p-3.5 font-semibold">Admin</th>
                  <th className="p-3.5 font-semibold">Action</th>
                  <th className="p-3.5 font-semibold">Entity</th>
                  <th className="p-3.5 font-semibold">Target ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((log) => (
                  <tr key={log._id}>
                    <td className="p-3.5 text-slate-600">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="p-3.5 font-medium text-slate-800">
                      {log.adminEmail ?? log.adminUserId}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-full bg-[#E9F6EF] px-2.5 py-0.5 text-xs font-semibold text-[#064E32]">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3.5 font-semibold text-slate-700">
                      {log.targetEntity}
                    </td>
                    <td className="p-3.5 font-mono text-xs text-slate-600">
                      {log.targetId}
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
