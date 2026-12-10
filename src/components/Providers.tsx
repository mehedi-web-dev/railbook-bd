"use client";

import React from "react";
import { LanguageProvider } from "@/context/LanguageContext";
import { RailBookAiWidget } from "@/components/ai/RailBookAiWidget";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      {children}
      <RailBookAiWidget />
    </LanguageProvider>
  );
}
