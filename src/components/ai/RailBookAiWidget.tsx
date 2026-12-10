"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  X,
  RotateCcw,
  Trash2,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { sendAiChatApi, type AiChatHistoryItem } from "@/lib/railway-api";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
}

export function RailBookAiWidget() {
  const { lang, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const msgCounterRef = useRef(0);

  useEffect(() => {
    if (isOpen && typeof endRef.current?.scrollIntoView === "function") {
      endRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, isOpen]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;

    msgCounterRef.current += 1;
    const userMessage: ChatMessage = {
      id: `user-${msgCounterRef.current}`,
      role: "user",
      text: trimmed,
    };

    const historyForRequest: AiChatHistoryItem[] = messages
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setErrorMsg(null);
    setLastFailedPrompt(null);
    setLoading(true);

    try {
      const res = await sendAiChatApi({
        message: trimmed,
        history: historyForRequest,
        language: lang,
      });
      msgCounterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `model-${msgCounterRef.current}`,
          role: "model",
          text: res.reply,
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.ai.errorText);
      setLastFailedPrompt(trimmed);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    if (!lastFailedPrompt || loading) return;
    const retryPrompt = lastFailedPrompt;
    setMessages((prev) => prev.slice(0, -1));
    void sendMessage(retryPrompt);
  };

  const handleClear = () => {
    if (loading) return;
    setMessages([]);
    setErrorMsg(null);
    setLastFailedPrompt(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {isOpen && (
        <section
          aria-label={t.ai.title}
          className="flex h-[520px] max-h-[82vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-[390px]"
        >
          {/* Header */}
          <header className="flex items-center justify-between bg-[#087443] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold leading-tight">{t.ai.title}</h2>
                <p className="text-[11px] text-emerald-100">
                  {t.ai.statusOnline}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClear}
                disabled={loading || messages.length === 0}
                aria-label={t.ai.clearLabel}
                title={t.ai.clearLabel}
                className="rounded-lg p-1.5 text-emerald-100 transition hover:bg-white/15 hover:text-white disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t.ai.closeLabel}
                title={t.ai.closeLabel}
                className="rounded-lg p-1.5 text-emerald-100 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
            {/* Welcome bubble */}
            <div className="flex items-start gap-2">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E9F6EF] text-[#087443]">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-[#087443]/15 bg-white px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 shadow-2xs">
                <p>{t.ai.welcomeMessage}</p>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  {t.ai.authRequiredHint}
                </p>
              </div>
            </div>

            {/* Suggested Questions when conversation is fresh */}
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-1.5 pl-9">
                {t.ai.suggestedQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => void sendMessage(question)}
                    className="rounded-full border border-[#087443]/25 bg-[#E9F6EF] px-3 py-1 text-left text-[11px] font-medium text-[#064E32] transition hover:bg-[#087443] hover:text-white"
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            {/* Conversation turns */}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start gap-2"
                }`}
              >
                {msg.role === "model" && (
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E9F6EF] text-[#087443]">
                    <Bot className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[84%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "rounded-tr-sm bg-[#087443] text-white"
                      : "rounded-tl-sm border border-slate-200 bg-white text-slate-800 shadow-2xs"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {/* Loading state */}
            {loading && (
              <div className="flex items-center gap-2 pl-9 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#087443]" />
                <span>{t.ai.loadingText}</span>
              </div>
            )}

            {/* Error state with Retry */}
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <p>{errorMsg}</p>
                    {lastFailedPrompt && (
                      <button
                        type="button"
                        onClick={handleRetry}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-800"
                      >
                        <RotateCcw className="h-3 w-3" />
                        {t.ai.retryLabel}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-end gap-2 border-t border-slate-200 bg-white p-3"
          >
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t.ai.inputPlaceholder}
              aria-label={t.ai.inputPlaceholder}
              className="max-h-24 min-h-[38px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#087443] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={t.ai.sendLabel}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#087443] text-white transition hover:bg-[#064E32] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? t.ai.closeLabel : t.ai.launcherLabel}
        aria-expanded={isOpen}
        className="flex h-14 w-14 items-center justify-center rounded-full bg-[#087443] text-white shadow-lg transition hover:scale-105 hover:bg-[#064E32] focus:outline-none focus:ring-2 focus:ring-[#087443] focus:ring-offset-2"
      >
        {isOpen ? <X className="h-6 w-6" /> : <Bot className="h-6 w-6" />}
      </button>
    </div>
  );
}
