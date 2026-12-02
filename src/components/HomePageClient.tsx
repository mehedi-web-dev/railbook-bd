"use client";

import React, { useState } from "react";
import { LanguageProvider } from "@/context/LanguageContext";
import { Navbar } from "@/components/Navbar";
import { HeroSection } from "@/components/HeroSection";
import { PopularRoutes } from "@/components/PopularRoutes";
import { FeaturedTrains } from "@/components/FeaturedTrains";
import { WhyChooseSection } from "@/components/WhyChooseSection";
import { HowItWorksSection } from "@/components/HowItWorksSection";
import { BookingCTA } from "@/components/BookingCTA";
import { Footer } from "@/components/Footer";

function getDefaultDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split("T")[0];
}

function HomeContent() {
  const [fromCode, setFromCode] = useState("DA");
  const [toCode, setToCode] = useState("CGP");
  const [date, setDate] = useState<string>(getDefaultDate);
  const [passengers, setPassengers] = useState(1);
  const [searchSubmitted, setSearchSubmitted] = useState(false);

  const handleSwap = () => {
    setFromCode(toCode);
    setToCode(fromCode);
  };

  const handleSearch = () => {
    setSearchSubmitted(true);
  };

  const handleClearSearch = () => {
    setSearchSubmitted(false);
  };

  const handleSelectRoute = (newFrom: string, newTo: string) => {
    setFromCode(newFrom);
    setToCode(newTo);
    setSearchSubmitted(true);
    const searchEl = document.getElementById("search");
    if (searchEl) {
      searchEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <Navbar />
      <main className="flex-1">
        <HeroSection
          fromCode={fromCode}
          toCode={toCode}
          date={date}
          passengers={passengers}
          onFromChange={setFromCode}
          onToChange={setToCode}
          onDateChange={setDate}
          onPassengersChange={setPassengers}
          onSwap={handleSwap}
          onSearch={handleSearch}
          searchSubmitted={searchSubmitted}
          onClearSearch={handleClearSearch}
        />
        <PopularRoutes onSelectRoute={handleSelectRoute} />
        <FeaturedTrains
          activeFromCode={fromCode}
          activeToCode={toCode}
          isFiltered={searchSubmitted}
          onResetFilter={handleClearSearch}
        />
        <WhyChooseSection />
        <HowItWorksSection />
        <BookingCTA />
      </main>
      <Footer />
    </div>
  );
}

export function HomePageClient() {
  return (
    <LanguageProvider>
      <HomeContent />
    </LanguageProvider>
  );
}
