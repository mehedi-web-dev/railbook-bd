"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, AlertCircle, Info, Loader2, ArrowLeft } from "lucide-react";
import { requestPasswordReset } from "@/lib/auth-client";
import { isValidEmail } from "@/lib/validation";
import { useLanguage } from "@/context/LanguageContext";

export function ForgotPasswordForm() {
  const { t } = useLanguage();

  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!email.trim()) {
      setFieldError(t.auth.errors.requiredField);
      return;
    }
    if (!isValidEmail(email)) {
      setFieldError(t.auth.errors.invalidEmail);
      return;
    }
    setFieldError(null);

    setSubmitting(true);
    try {
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/reset-password`
          : "/reset-password";

      const result = await requestPasswordReset({
        email: email.trim(),
        redirectTo,
      });

      if (result?.error) {
        setServerError(result.error.message || t.auth.errors.genericError);
        return;
      }

      setSubmitted(true);
    } catch {
      setServerError(t.auth.errors.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div
        role="status"
        className="rounded-xl border border-[#087443]/25 bg-[#E9F6EF] p-5"
      >
        <div className="flex items-start gap-3">
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-[#087443]"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-base font-bold text-[#064E32]">
              {t.auth.forgotResponseTitle}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
              {t.auth.forgotResponseNotice}
            </p>
          </div>
        </div>
        <div className="mt-5">
          <Link
            href="/login"
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#087443] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#064E32]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.auth.backToLogin}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="forgot-email"
          className="mb-1.5 block text-sm font-semibold text-slate-700"
        >
          {t.auth.emailAddress}
        </label>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="forgot-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldError(null);
            }}
            placeholder={t.auth.emailPlaceholder}
            aria-invalid={Boolean(fieldError)}
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 text-sm text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
          />
        </div>
        {fieldError && (
          <p className="mt-1 text-xs font-medium text-red-600">{fieldError}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#087443] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#064E32] focus:outline-none focus:ring-2 focus:ring-[#087443] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
      >
        {submitting && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        )}
        <span>
          {submitting ? t.auth.sendingRequest : t.auth.sendResetLink}
        </span>
      </button>

      <div className="pt-2 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#087443] hover:text-[#064E32] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.auth.backToLogin}</span>
        </Link>
      </div>
    </form>
  );
}
