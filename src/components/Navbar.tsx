"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Menu,
  X,
  TrainFront,
  Globe,
  User,
  LayoutDashboard,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useSession, signOut } from "@/lib/auth-client";

export function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const { data: session, isPending, refetch } = useSession();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const navLinks = [
    { label: t.nav.home, href: "/#home" },
    { label: t.nav.trains, href: "/#trains" },
    { label: t.nav.routes, href: "/#routes" },
    { label: t.nav.about, href: "/#about" },
    { label: t.nav.contact, href: "/#contact" },
  ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      if (typeof refetch === "function") {
        await refetch();
      }
      setProfileMenuOpen(false);
      setMobileOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const user = session?.user;
  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() ?? "U";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#087443] text-white shadow-sm">
            <TrainFront className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">
            RailBook <span className="text-[#087443]">BD</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Main Navigation"
          className="hidden items-center gap-7 lg:flex"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-slate-600 transition-colors hover:text-[#087443]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          {/* Language Toggle */}
          <div
            role="group"
            aria-label="Language selector"
            className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
          >
            <Globe
              className="ml-2 mr-1 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                lang === "en"
                  ? "bg-white text-[#064E32] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("bn")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                lang === "bn"
                  ? "bg-white text-[#064E32] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              বাংলা
            </button>
          </div>

          {/* Session-aware Auth Controls */}
          {isPending ? (
            <div
              aria-label="Loading session"
              className="flex items-center gap-2"
            >
              <div className="h-9 w-24 animate-pulse rounded-lg bg-slate-100" />
            </div>
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 transition-colors hover:border-[#087443]/40 hover:bg-[#E9F6EF]/40"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#087443] text-xs font-bold text-white">
                  {userInitial}
                </span>
                <span className="max-w-[140px] truncate">{user.name}</span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-400 transition-transform ${
                    profileMenuOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 shadow-lg"
                >
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>

                  <div className="mt-1.5 space-y-1">
                    <Link
                      href="/dashboard"
                      role="menuitem"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-[#E9F6EF] hover:text-[#064E32]"
                    >
                      <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                      <span>{t.auth.myDashboard}</span>
                    </Link>

                    <button
                      type="button"
                      role="menuitem"
                      disabled={signingOut}
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>{t.auth.signOut}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-[#087443]/40 hover:bg-[#E9F6EF]/50 hover:text-[#064E32]"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#087443] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#064E32]"
              >
                {t.nav.register}
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <div className="flex items-center gap-2 lg:hidden">
          <div
            role="group"
            aria-label="Language selector"
            className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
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
              className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
                lang === "bn"
                  ? "bg-white text-[#064E32] shadow-xs"
                  : "text-slate-600"
              }`}
            >
              বাংলা
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 lg:hidden">
          <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={handleNavClick}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-[#E9F6EF] hover:text-[#064E32]"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {isPending ? (
              <div className="h-10 w-full animate-pulse rounded-lg bg-slate-100" />
            ) : user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-3 rounded-xl bg-[#E9F6EF]/60 px-3 py-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#087443] text-xs font-bold text-white">
                    <User className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {user.email}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/dashboard"
                    onClick={handleNavClick}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                    <span>{t.auth.myDashboard}</span>
                  </Link>
                  <button
                    type="button"
                    disabled={signingOut}
                    onClick={handleSignOut}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{t.auth.signOut}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  onClick={handleNavClick}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  onClick={handleNavClick}
                  className="rounded-lg bg-[#087443] px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#064E32]"
                >
                  {t.nav.register}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
