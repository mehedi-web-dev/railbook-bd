"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useSession } from "@/lib/auth-client";
import { verifyAdminAccessApi } from "@/lib/admin-api";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    if (isPending) return;

    if (!session?.user) {
      const target = pathname && pathname.startsWith("/") ? pathname : "/admin";
      router.replace(`/login?callbackUrl=${encodeURIComponent(target)}`);
      return;
    }

    let active = true;
    verifyAdminAccessApi()
      .then(() => {
        if (active) setAuthorized(true);
      })
      .catch(() => {
        if (active) setAuthorized(false);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [isPending, session, router, pathname]);

  if (isPending || checking || !session?.user) {
    return (
      <div
        role="status"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4"
      >
        <Loader2 className="h-8 w-8 animate-spin text-[#087443]" />
        <p className="text-sm font-medium text-slate-600">
          {t.dashboard.loadingSession}
        </p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">
            {t.admin.forbiddenTitle}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            {t.admin.forbiddenDesc}
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex rounded-xl bg-[#087443] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#064E32]"
          >
            {t.admin.backToDashboard}
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
