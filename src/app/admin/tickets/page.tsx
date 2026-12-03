"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Loader2, AlertCircle, ExternalLink, Ticket } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import { adminListTicketsApi } from "@/lib/admin-api";
import { getTicketPdfUrl, type DigitalTicketItem } from "@/lib/railway-api";

export default function AdminTicketsPage() {
  const { t } = useLanguage();
  const [tickets, setTickets] = useState<DigitalTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [ticketStatus, setTicketStatus] = useState("");

  const loadTickets = useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const res = await adminListTicketsApi({
        limit: 30,
        search: search.trim() || undefined,
        ticketStatus: ticketStatus || undefined,
      });
      setTickets(res.tickets);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.auth.errors.genericError
      );
    } finally {
      setLoading(false);
    }
  }, [search, ticketStatus, t.auth.errors.genericError]);

  useEffect(() => {
    const timer = setTimeout(() => void loadTickets(), 0);
    return () => clearTimeout(timer);
  }, [loadTickets]);

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Ticket className="h-6 w-6 text-[#086A42]" />
            {t.tickets.adminTitle}
          </h1>
          <p className="text-sm text-slate-500">{t.tickets.adminSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ticket Ref, Booking Ref, or User ID"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={ticketStatus}
            onChange={(e) => setTicketStatus(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">All Ticket Statuses</option>
            <option value="ISSUED">ISSUED</option>
            <option value="CANCELLED">CANCELLED</option>
            <option value="REFUND_PENDING">REFUND_PENDING</option>
            <option value="REFUNDED">REFUNDED</option>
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
                <th className="px-4 py-3">{t.tickets.ticketRef}</th>
                <th className="px-4 py-3">{t.tickets.bookingRef}</th>
                <th className="px-4 py-3">Journey</th>
                <th className="px-4 py-3">{t.tickets.passengers}</th>
                <th className="px-4 py-3">{t.admin.common.status}</th>
                <th className="px-4 py-3">{t.tickets.issuedAt}</th>
                <th className="px-4 py-3">{t.admin.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#086A42]" />
                  </td>
                </tr>
              ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    {t.admin.common.noRecords}
                  </td>
                </tr>
              ) : (
                tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td className="px-4 py-3 font-mono font-semibold text-[#086A42]">
                      {ticket.ticketReference}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {ticket.booking?.bookingReference ?? "Unavailable"}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <p className="font-medium">
                        {ticket.booking?.train?.name ?? "Unavailable"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {ticket.booking?.originStation?.code ?? "—"} →{" "}
                        {ticket.booking?.destinationStation?.code ?? "—"} •{" "}
                        {ticket.booking?.journeyDate ?? "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {ticket.booking?.passengerCount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          ticket.ticketStatus === "ISSUED"
                            ? "bg-[#E9F6EF] text-[#064E32]"
                            : ticket.ticketStatus === "CANCELLED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {ticket.ticketStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(ticket.issuedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <a
                          href={getTicketPdfUrl(ticket.ticketReference)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#086A42] hover:underline"
                        >
                          PDF
                        </a>
                        <Link
                          href={`/ticket/verify/${ticket.ticketReference}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Verify
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
