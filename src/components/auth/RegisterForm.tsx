"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  User,
  Mail,
  Lock,
  Phone,
  Globe,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { signUp, useSession } from "@/lib/auth-client";
import {
  isValidEmail,
  isStrongPassword,
  isValidPhone,
} from "@/lib/validation";
import { useLanguage } from "@/context/LanguageContext";
import type { Language } from "@/types/railway";

interface RegisterErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  phone?: string;
}

export function RegisterForm() {
  const { lang, t } = useLanguage();
  const { refetch } = useSession();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(lang);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    emailVerified: boolean;
    hasSession: boolean;
  } | null>(null);

  const validate = (): boolean => {
    const errors: RegisterErrors = {};

    if (!fullName.trim()) {
      errors.fullName = t.auth.errors.requiredField;
    }

    if (!email.trim()) {
      errors.email = t.auth.errors.requiredField;
    } else if (!isValidEmail(email)) {
      errors.email = t.auth.errors.invalidEmail;
    }

    if (!password) {
      errors.password = t.auth.errors.requiredField;
    } else if (!isStrongPassword(password)) {
      errors.password = t.auth.errors.weakPassword;
    }

    if (!confirmPassword) {
      errors.confirmPassword = t.auth.errors.requiredField;
    } else if (password !== confirmPassword) {
      errors.confirmPassword = t.auth.errors.passwordMismatch;
    }

    if (phone.trim() && !isValidPhone(phone)) {
      errors.phone = t.auth.errors.invalidPhone;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      // Never send `role` from public registration; backend enforces `defaultRole: 'user'`
      const payload = {
        name: fullName.trim(),
        email: email.trim(),
        password,
        preferredLanguage,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      } as Parameters<typeof signUp.email>[0];

      const result = await signUp.email(payload);

      if (result?.error) {
        const msg = result.error.message ?? "";
        const status = result.error.status;
        if (
          status === 409 ||
          status === 422 ||
          /exist|duplicate|already/i.test(msg)
        ) {
          setServerError(t.auth.errors.duplicateEmail);
        } else {
          setServerError(msg || t.auth.errors.genericError);
        }
        return;
      }

      if (typeof refetch === "function") {
        await refetch();
      }

      setSuccessInfo({
        emailVerified: Boolean(result?.data?.user?.emailVerified),
        hasSession: Boolean(result?.data?.token || result?.data?.user),
      });
    } catch (err) {
      if (err instanceof TypeError) {
        setServerError(t.auth.errors.networkError);
      } else {
        setServerError(
          err instanceof Error ? err.message : t.auth.errors.genericError
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (successInfo) {
    return (
      <div
        role="status"
        className="rounded-xl border border-[#087443]/25 bg-[#E9F6EF] p-5 text-center"
      >
        <CheckCircle2
          className="mx-auto h-10 w-10 text-[#087443]"
          aria-hidden="true"
        />
        <h2 className="mt-3 text-lg font-bold text-[#064E32]">
          {t.auth.registerSuccessTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          {successInfo.emailVerified
            ? t.auth.registerSuccessVerified
            : t.auth.registerSuccessUnverified}
        </p>
        <div className="mt-5 flex flex-col gap-2.5">
          {successInfo.hasSession ? (
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#087443] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#064E32]"
            >
              {t.auth.goToDashboard}
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-[#087443] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#064E32]"
            >
              {t.auth.goToLogin}
            </Link>
          )}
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

      {/* Full Name */}
      <div>
        <label
          htmlFor="register-name"
          className="mb-1.5 block text-sm font-semibold text-slate-700"
        >
          {t.auth.fullName}
        </label>
        <div className="relative">
          <User
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
            }}
            placeholder={t.auth.fullNamePlaceholder}
            aria-invalid={Boolean(fieldErrors.fullName)}
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 text-sm text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
          />
        </div>
        {fieldErrors.fullName && (
          <p className="mt-1 text-xs font-medium text-red-600">
            {fieldErrors.fullName}
          </p>
        )}
      </div>

      {/* Email */}
      <div>
        <label
          htmlFor="register-email"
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
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }}
            placeholder={t.auth.emailPlaceholder}
            aria-invalid={Boolean(fieldErrors.email)}
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3.5 text-sm text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
          />
        </div>
        {fieldErrors.email && (
          <p className="mt-1 text-xs font-medium text-red-600">
            {fieldErrors.email}
          </p>
        )}
      </div>

      {/* Phone (Optional) & Preferred Language */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="register-phone"
            className="mb-1.5 block text-sm font-semibold text-slate-700"
          >
            {t.auth.phoneLabel}
          </label>
          <div className="relative">
            <Phone
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setFieldErrors((prev) => ({ ...prev, phone: undefined }));
              }}
              placeholder={t.auth.phonePlaceholder}
              aria-invalid={Boolean(fieldErrors.phone)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3 text-sm text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
            />
          </div>
          {fieldErrors.phone && (
            <p className="mt-1 text-xs font-medium text-red-600">
              {fieldErrors.phone}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-language"
            className="mb-1.5 block text-sm font-semibold text-slate-700"
          >
            {t.auth.preferredLanguage}
          </label>
          <div className="relative">
            <Globe
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <select
              id="register-language"
              value={preferredLanguage}
              onChange={(e) =>
                setPreferredLanguage(e.target.value as Language)
              }
              className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-3 text-sm text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
            >
              <option value="en">{t.auth.languageEnglish}</option>
              <option value="bn">{t.auth.languageBangla}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Password */}
      <div>
        <label
          htmlFor="register-password"
          className="mb-1.5 block text-sm font-semibold text-slate-700"
        >
          {t.auth.password}
        </label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="register-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setFieldErrors((prev) => ({ ...prev, password: undefined }));
            }}
            placeholder={t.auth.passwordPlaceholder}
            aria-invalid={Boolean(fieldErrors.password)}
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? t.auth.hidePassword : t.auth.showPassword
            }
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-slate-600"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-500">{t.auth.passwordHint}</p>
        {fieldErrors.password && (
          <p className="mt-1 text-xs font-medium text-red-600">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {/* Confirm Password */}
      <div>
        <label
          htmlFor="register-confirm-password"
          className="mb-1.5 block text-sm font-semibold text-slate-700"
        >
          {t.auth.confirmPassword}
        </label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="register-confirm-password"
            type={showConfirmPassword ? "text" : "password"}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setFieldErrors((prev) => ({
                ...prev,
                confirmPassword: undefined,
              }));
            }}
            placeholder={t.auth.confirmPasswordPlaceholder}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm text-slate-900 transition-colors focus:border-[#087443] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087443]/15"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={
              showConfirmPassword ? t.auth.hidePassword : t.auth.showPassword
            }
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-slate-600"
          >
            {showConfirmPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        {fieldErrors.confirmPassword && (
          <p className="mt-1 text-xs font-medium text-red-600">
            {fieldErrors.confirmPassword}
          </p>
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
          {submitting ? t.auth.creatingAccount : t.auth.createAccount}
        </span>
      </button>

      <p className="pt-2 text-center text-sm text-slate-600">
        {t.auth.haveAccount}{" "}
        <Link
          href="/login"
          className="font-semibold text-[#087443] hover:text-[#064E32] hover:underline"
        >
          {t.auth.signIn}
        </Link>
      </p>
    </form>
  );
}
