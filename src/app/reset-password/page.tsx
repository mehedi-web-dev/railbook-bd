"use client";

import React, { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { useLanguage } from "@/context/LanguageContext";

export default function ResetPasswordPage() {
  const { t } = useLanguage();

  return (
    <AuthShell title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle}>
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
        }
      >
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
