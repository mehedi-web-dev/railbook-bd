"use client";

import React, { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { useLanguage } from "@/context/LanguageContext";

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLanguage();

  useEffect(() => {
    if (!isPending && !session?.user) {
      const target = pathname && pathname.startsWith("/") ? pathname : "/dashboard";
      router.replace(`/login?callbackUrl=${encodeURIComponent(target)}`);
    }
  }, [isPending, session, router, pathname]);

  if (isPending || !session?.user) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4"
      >
        <Loader2
          className="h-8 w-8 animate-spin text-[#087443]"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-slate-600">
          {t.dashboard.loadingSession}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
