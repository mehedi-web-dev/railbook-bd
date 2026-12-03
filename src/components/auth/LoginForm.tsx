"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, AlertCircle, Loader2 } from "lucide-react";
import { signIn, useSession } from "@/lib/auth-client";
import { sanitizeCallbackUrl } from "@/lib/redirect";
import { isValidEmail } from "@/lib/validation";
import { useLanguage } from "@/context/LanguageContext";

export function LoginForm() {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, refetch } = useSession();

  const callbackUrl = sanitizeCallbackUrl(
    searchParams.get("callbackUrl") ?? searchParams.get("next"),
    "/dashboard"
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (session?.user) {
      router.replace(callbackUrl);
    }
  }, [session, router, callbackUrl]);

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errors.email = t.auth.errors.requiredField;
    } else if (!isValidEmail(email)) {
      errors.email = t.auth.errors.invalidEmail;
    }

    if (!password) {
      errors.password = t.auth.errors.requiredField;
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
      const result = await signIn.email({
        email: email.trim(),
        password,
        rememberMe,
      });

      if (result?.error) {
        const status = result.error.status;
        if (status === 401 || status === 400 || status === 403) {
          setServerError(
            result.error.message || t.auth.errors.invalidCredentials
          );
        } else {
          setServerError(result.error.message || t.auth.errors.genericError);
        }
        return;
      }

      if (typeof refetch === "function") {
        await refetch();
      }
      router.push(callbackUrl);
      router.refresh();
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
          htmlFor="login-email"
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
            id="login-email"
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

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="login-password"
            className="block text-sm font-semibold text-slate-700"
          >
            {t.auth.password}
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[#087443] hover:text-[#064E32] hover:underline"
          >
            {t.auth.forgotPassword}
          </Link>
        </div>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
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
        {fieldErrors.password && (
          <p className="mt-1 text-xs font-medium text-red-600">
            {fieldErrors.password}
          </p>
        )}
      </div>

      <div className="flex items-center">
        <input
          id="remember-me"
          type="checkbox"
          checked={rememberMe}
          onChange={(e) => setRememberMe(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-[#087443] focus:ring-[#087443]"
        />
        <label
          htmlFor="remember-me"
          className="ml-2 text-sm text-slate-600 select-none"
        >
          {t.auth.rememberMe}
        </label>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#087443] px-4 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#064E32] focus:outline-none focus:ring-2 focus:ring-[#087443] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65"
      >
        {submitting && (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        )}
        <span>{submitting ? t.auth.signingIn : t.auth.signIn}</span>
      </button>

      <p className="pt-2 text-center text-sm text-slate-600">
        {t.auth.noAccount}{" "}
        <Link
          href="/register"
          className="font-semibold text-[#087443] hover:text-[#064E32] hover:underline"
        >
          {t.auth.createAccount}
        </Link>
      </p>
    </form>
  );
}
