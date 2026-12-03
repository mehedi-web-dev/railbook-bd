"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { PopularRoutes } from "@/components/PopularRoutes";
import { FeaturedTrains } from "@/components/FeaturedTrains";
import { WhyChooseSection } from "@/components/WhyChooseSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { BookingCTA } from "@/components/BookingCTA";
import { Footer } from "@/components/Footer";
import { useLanguage } from "@/context/LanguageContext";
import { getTomorrowDhakaDate } from "@/lib/date";
import {
  fetchActiveStations,
  type BackendStation,
} from "@/lib/railway-api";

export function HomePageClient() {
  const { t } = useLanguage();
  const router = useRouter();

  const [stations, setStations] = useState<BackendStation[]>([]);
  const [stationsLoading, setStationsLoading] = useState(true);
  const [stationsError, setStationsError] = useState<string | null>(null);

  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [date, setDate] = useState<string>(getTomorrowDhakaDate);
  const [passengers, setPassengers] = useState(1);

  useEffect(() => {
    let active = true;
    fetchActiveStations(50)
      .then((list) => {
        if (!active) return;
        setStations(list);
        setStationsError(null);
        const dhaka = list.find((s) => s.code === "DA");
        const cgp = list.find((s) => s.code === "CGP");
        if (dhaka && cgp) {
          setFromId((prev) => prev || dhaka._id);
          setToId((prev) => prev || cgp._id);
        } else if (list.length >= 2) {
          setFromId((prev) => prev || list[0]._id);
          setToId((prev) => prev || list[1]._id);
        }
      })
      .catch(() => {
        if (!active) return;
        setStationsError(t.searchPage.stationsLoadError);
      })
      .finally(() => {
        if (active) setStationsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [t.searchPage.stationsLoadError]);

  const handleSwap = () => {
    setFromId(toId);
    setToId(fromId);
  };

  const handleSearch = () => {
    const qs = new URLSearchParams({
      from: fromId,
      to: toId,
      date,
      passengers: String(passengers),
    });
    router.push(`/search?${qs.toString()}`);
  };

  const handleSelectRoute = (fromCode: string, toCode: string) => {
    const matchedFrom = stations.find((s) => s.code === fromCode);
    const matchedTo = stations.find((s) => s.code === toCode);
    if (matchedFrom) setFromId(matchedFrom._id);
    if (matchedTo) setToId(matchedTo._id);

    const searchEl = document.getElementById("search");
    if (searchEl) {
      searchEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const selectedFromCode =
    stations.find((s) => s._id === fromId)?.code ?? undefined;
  const selectedToCode =
    stations.find((s) => s._id === toId)?.code ?? undefined;

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">
        <HeroSection
          stations={stations}
          stationsLoading={stationsLoading}
          stationsError={stationsError}
          fromId={fromId}
          toId={toId}
          date={date}
          passengers={passengers}
          onFromChange={setFromId}
          onToChange={setToId}
          onDateChange={setDate}
          onPassengersChange={setPassengers}
          onSwap={handleSwap}
          onSearch={handleSearch}
        />
        <PopularRoutes onSelectRoute={handleSelectRoute} />
        <FeaturedTrains
          activeFromCode={selectedFromCode}
          activeToCode={selectedToCode}
        />
        <WhyChooseSection />
        <HowItWorksSection />
        <BookingCTA />
      </main>
      <Footer />
    </div>
  );
}
