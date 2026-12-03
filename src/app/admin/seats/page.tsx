"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Plus, Loader2, AlertCircle } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useLanguage } from "@/context/LanguageContext";
import {
  adminBulkCreateSeatsApi,
  adminListCoachesByTrainApi,
  adminListSeatsByCoachApi,
  adminListTrainsApi,
  adminUpdateSeatApi,
  type AdminCoach,
  type AdminSeat,
  type AdminTrain,
} from "@/lib/admin-api";

export default function AdminSeatsPage() {
  const { t } = useLanguage();
  const [trains, setTrains] = useState<AdminTrain[]>([]);
  const [coaches, setCoaches] = useState<AdminCoach[]>([]);
  const [seats, setSeats] = useState<AdminSeat[]>([]);
  const [selectedTrainId, setSelectedTrainId] = useState("");
  const [selectedCoachId, setSelectedCoachId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newSeatNumber, setNewSeatNumber] = useState("");
  const [newSeatType, setNewSeatType] = useState("Window");
  const [newSeatPosition, setNewSeatPosition] = useState("Window");

  const loadSeats = useCallback(async (coachId: string) => {
    if (!coachId) {
      setSeats([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await adminListSeatsByCoachApi(coachId);
      setSeats(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    } finally {
      setLoading(false);
    }
  }, [t.auth.errors.genericError]);

  const loadCoaches = useCallback(
    async (trainId: string) => {
      if (!trainId) return;
      const res = await adminListCoachesByTrainApi(trainId);
      setCoaches(res.items);
      if (res.items.length > 0) {
        setSelectedCoachId(res.items[0]._id);
        await loadSeats(res.items[0]._id);
      } else {
        setSelectedCoachId("");
        setSeats([]);
        setLoading(false);
      }
    },
    [loadSeats]
  );

  useEffect(() => {
    let active = true;
    adminListTrainsApi({ limit: 50 })
      .then((res) => {
        if (!active) return;
        setTrains(res.items);
        if (res.items.length > 0) {
          setSelectedTrainId(res.items[0]._id);
          void loadCoaches(res.items[0]._id);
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

  const handleAddSeat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCoachId || !newSeatNumber.trim()) return;
    setError(null);
    try {
      await adminBulkCreateSeatsApi({
        coach: selectedCoachId,
        seats: [
          {
            seatNumber: newSeatNumber.trim(),
            seatType: newSeatType,
            seatPosition: newSeatPosition,
          },
        ],
      });
      setNewSeatNumber("");
      await loadSeats(selectedCoachId);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.errors.genericError);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h1 className="text-2xl font-extrabold text-slate-900">
            {t.admin.nav.seats}
          </h1>
          <div className="flex flex-wrap gap-2">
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
            <select
              value={selectedCoachId}
              onChange={(e) => {
                setSelectedCoachId(e.target.value);
                void loadSeats(e.target.value);
              }}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              {coaches.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.coachCode} ({c.coachClass})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Add Seat Form */}
        <form
          onSubmit={handleAddSeat}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4"
        >
          <input
            required
            placeholder="Seat # (e.g. C1)"
            value={newSeatNumber}
            onChange={(e) => setNewSeatNumber(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 px-3 text-sm uppercase"
          />
          <select
            value={newSeatType}
            onChange={(e) => setNewSeatType(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
          >
            <option value="Window">Window</option>
            <option value="Aisle">Aisle</option>
            <option value="Standard">Standard</option>
            <option value="Berth_Lower">Berth_Lower</option>
            <option value="Berth_Upper">Berth_Upper</option>
          </select>
          <select
            value={newSeatPosition}
            onChange={(e) => setNewSeatPosition(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 px-3 text-sm"
          >
            <option value="Window">Window</option>
            <option value="Aisle">Aisle</option>
            <option value="Middle">Middle</option>
            <option value="Lower">Lower</option>
            <option value="Upper">Upper</option>
          </select>
          <button
            type="submit"
            disabled={!selectedCoachId}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#087443] px-4 text-sm font-semibold text-white hover:bg-[#064E32] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>Add Seat</span>
          </button>
        </form>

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
                  <th className="p-3.5 font-semibold">Seat #</th>
                  <th className="p-3.5 font-semibold">Type</th>
                  <th className="p-3.5 font-semibold">Position</th>
                  <th className="p-3.5 font-semibold">{t.admin.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {seats.map((seat) => (
                  <tr key={seat._id}>
                    <td className="p-3.5 font-mono font-bold text-slate-900">
                      {seat.seatNumber}
                    </td>
                    <td className="p-3.5 text-slate-700">{seat.seatType}</td>
                    <td className="p-3.5 text-slate-700">
                      {seat.seatPosition}
                    </td>
                    <td className="p-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          void adminUpdateSeatApi(seat._id, {
                            isActive: !seat.isActive,
                          })
                            .then(() => loadSeats(selectedCoachId))
                            .catch((err) =>
                              setError(
                                err instanceof Error
                                  ? err.message
                                  : t.auth.errors.genericError
                              )
                            )
                        }
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          seat.isActive
                            ? "bg-[#E9F6EF] text-[#064E32]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {seat.isActive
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
      </div>
    </AdminLayout>
  );
}
