"use client";

import React, { useState, useRef, useEffect, useId } from "react";
import { MapPin, ChevronDown, Loader2 } from "lucide-react";
import type { BackendStation } from "@/lib/railway-api";
import { useLanguage } from "@/context/LanguageContext";

interface StationAutocompleteProps {
  id: string;
  label: string;
  placeholder: string;
  stations: BackendStation[];
  selectedId: string;
  onSelect: (stationId: string) => void;
  loading?: boolean;
  iconColorClass?: string;
}

export function StationAutocomplete({
  id,
  label,
  placeholder,
  stations,
  selectedId,
  onSelect,
  loading = false,
  iconColorClass = "text-[#087443]",
}: StationAutocompleteProps) {
  const { lang, t } = useLanguage();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedStation = stations.find((s) => s._id === selectedId) ?? null;

  const formatStationLabel = (s: BackendStation) =>
    lang === "en" ? `${s.name} (${s.nameBn})` : `${s.nameBn} (${s.name})`;

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  // Keep input text synced when selection or language changes while closed
  const displayValue = isOpen
    ? query
    : selectedStation
      ? formatStationLabel(selectedStation)
      : "";

  const filteredStations = query.trim()
    ? stations.filter((s) => {
        const q = query.trim().toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.nameBn.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.district.toLowerCase().includes(q)
        );
      })
    : stations;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleOpen = () => {
    setIsOpen(true);
    setQuery("");
    setActiveIndex(0);
  };

  const handleChoose = (station: BackendStation) => {
    onSelect(station._id);
    setIsOpen(false);
    setQuery("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
      e.preventDefault();
      handleOpen();
      return;
    }

    if (!isOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredStations.length > 0 ? (prev + 1) % filteredStations.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredStations.length > 0
          ? (prev - 1 + filteredStations.length) % filteredStations.length
          : 0
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredStations[activeIndex];
      if (target) {
        handleChoose(target);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setQuery("");
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
      >
        {label}
      </label>

      <div className="relative">
        <MapPin
          className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${iconColorClass}`}
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            isOpen && filteredStations[activeIndex]
              ? `${listboxId}-opt-${filteredStations[activeIndex]._id}`
              : undefined
          }
          value={displayValue}
          placeholder={loading ? t.searchPage.loadingStations : placeholder}
          onFocus={handleOpen}
          onChange={(e) => {
            if (!isOpen) setIsOpen(true);
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-9 text-sm font-medium text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Toggle ${label}`}
          onClick={() => (isOpen ? setIsOpen(false) : handleOpen())}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          )}
        </button>
      </div>

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
        >
          {loading ? (
            <li className="px-3 py-2.5 text-sm text-slate-500">
              {t.searchPage.loadingStations}
            </li>
          ) : filteredStations.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-slate-500">
              {t.searchPage.noStationsFound}
            </li>
          ) : (
            filteredStations.map((station, index) => {
              const isSelected = station._id === selectedId;
              const isHighlighted = index === activeIndex;
              return (
                <li
                  key={station._id}
                  id={`${listboxId}-opt-${station._id}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleChoose(station);
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isHighlighted
                      ? "bg-[#E9F6EF] text-[#064E32]"
                      : isSelected
                        ? "bg-slate-50 font-semibold text-slate-900"
                        : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {lang === "en" ? station.name : station.nameBn}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {lang === "en" ? station.nameBn : station.name} •{" "}
                      {station.district}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                    {station.code}
                  </span>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
