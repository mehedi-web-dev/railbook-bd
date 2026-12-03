"use client";

import React, { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { useLanguage } from "@/context/LanguageContext";

export default function LoginPage() {
  const { t } = useLanguage();

  return (
    <AuthShell title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}>
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
        }
      >
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
