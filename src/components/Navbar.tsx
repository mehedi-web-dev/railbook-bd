"use client";

import React, { useState } from "react";
import { Menu, X, TrainFront, Globe, Lock } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

export function Navbar() {
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const navLinks = [
    { label: t.nav.home, href: "#home" },
    { label: t.nav.trains, href: "#trains" },
    { label: t.nav.routes, href: "#routes" },
    { label: t.nav.about, href: "#about" },
    { label: t.nav.contact, href: "#contact" },
  ];

  const handleNavClick = () => {
    setMobileOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <a
            href="#home"
            className="flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#087443] text-white shadow-sm">
              <TrainFront className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              RailBook <span className="text-[#087443]">BD</span>
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav
            aria-label="Main Navigation"
            className="hidden items-center gap-7 lg:flex"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-slate-600 transition-colors hover:text-[#087443]"
              >
                {link.label}
              </a>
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

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-[#087443]/40 hover:bg-[#E9F6EF]/50 hover:text-[#064E32]"
            >
              {t.nav.login}
            </button>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="rounded-lg bg-[#087443] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#064E32]"
            >
              {t.nav.register}
            </button>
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
                <a
                  key={link.href}
                  href={link.href}
                  onClick={handleNavClick}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-[#E9F6EF] hover:text-[#064E32]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setAuthModalOpen(true);
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                {t.nav.login}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setAuthModalOpen(true);
                }}
                className="rounded-lg bg-[#087443] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#064E32]"
              >
                {t.nav.register}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Lightweight Auth Preview Modal */}
      {authModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E9F6EF] text-[#087443]">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label={t.nav.close}
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <h3
              id="auth-modal-title"
              className="mt-4 text-lg font-bold text-slate-900"
            >
              {t.nav.authModalTitle}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {t.nav.authModalDesc}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="rounded-lg bg-[#087443] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#064E32]"
              >
                {t.nav.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
