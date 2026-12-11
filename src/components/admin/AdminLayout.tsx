"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  MapPin,
  TrainFront,
  Route,
  CalendarClock,
  Layers,
  Armchair,
  TicketCheck,
  Ticket,
  Banknote,
  CreditCard,
  AlertTriangle,
  Users,
  BarChart3,
  FileText,
  Menu,
  X,
  LogOut,
  Globe,
  ExternalLink,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { signOut, useSession } from "@/lib/auth-client";
import { AdminGuard } from "@/components/admin/AdminGuard";

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { lang, setLang, t } = useLanguage();
  const { data: session } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { href: "/admin", label: t.admin.nav.overview, icon: LayoutDashboard },
    { href: "/admin/stations", label: t.admin.nav.stations, icon: MapPin },
    { href: "/admin/trains", label: t.admin.nav.trains, icon: TrainFront },
    { href: "/admin/routes", label: t.admin.nav.routes, icon: Route },
    { href: "/admin/schedules", label: t.admin.nav.schedules, icon: CalendarClock },
    { href: "/admin/coaches", label: t.admin.nav.coaches, icon: Layers },
    { href: "/admin/seats", label: t.admin.nav.seats, icon: Armchair },
    { href: "/admin/bookings", label: t.admin.nav.bookings, icon: TicketCheck },
    { href: "/admin/tickets", label: t.admin.nav.tickets, icon: Ticket },
    { href: "/admin/fares", label: t.admin.nav.fares, icon: Banknote },
    { href: "/admin/payments", label: t.admin.nav.payments, icon: CreditCard },
    {
      href: "/admin/payment-reconciliation",
      label: t.admin.nav.reconciliation,
      icon: AlertTriangle,
    },
    { href: "/admin/users", label: t.admin.nav.users, icon: Users },
    { href: "/admin/reports", label: t.admin.nav.reports, icon: BarChart3 },
    { href: "/admin/audit-logs", label: t.admin.nav.auditLogs, icon: FileText },
  ];

  const handleSignOut = async () => {
    await signOut();
    router.push("/");
  };

  return (
    <AdminGuard>
      <div className="flex min-h-screen bg-slate-50 text-slate-900">
        {/* Desktop & Mobile Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-slate-200 bg-[#064E32] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
            <Link href="/admin" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#087443] text-white">
                <TrainFront className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight">
                RailBook <span className="text-[#E9F6EF]">Admin</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-1 text-emerald-100 hover:bg-white/10 lg:hidden"
              aria-label="Close sidebar"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav
            aria-label="Admin Navigation"
            className="flex-1 space-y-1 overflow-y-auto p-3"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#087443] text-white shadow-xs"
                      : "text-emerald-100/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
                aria-label="Open sidebar"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="text-sm font-bold text-slate-800">
                {t.admin.portalTitle}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                <Globe className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`rounded-md px-2 py-1 text-xs font-semibold ${
                    lang === "en"
                      ? "bg-white text-[#064E32] shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang("bn")}
                  className={`rounded-md px-2 py-1 text-xs font-semibold ${
                    lang === "bn"
                      ? "bg-white text-[#064E32] shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  বাংলা
                </button>
              </div>

              <Link
                href="/"
                className="hidden items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
              >
                <span>Site</span>
                <ExternalLink className="h-3 w-3" />
              </Link>

              <span className="hidden text-xs font-semibold text-slate-700 md:inline">
                {session?.user?.name}
              </span>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.auth.signOut}</span>
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </AdminGuard>
  );
}
