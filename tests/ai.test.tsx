import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LanguageProvider, useLanguage } from "@/context/LanguageContext";
import { RailBookAiWidget } from "@/components/ai/RailBookAiWidget";

const mockSendAiChatApi = vi.fn();

vi.mock("@/lib/railway-api", () => ({
  sendAiChatApi: (...args: unknown[]) => mockSendAiChatApi(...args),
}));

function LangToggleHelper() {
  const { lang, setLang } = useLanguage();
  return (
    <button type="button" onClick={() => setLang(lang === "en" ? "bn" : "en")}>
      SwitchLang
    </button>
  );
}

function renderWidget() {
  return render(
    <LanguageProvider>
      <LangToggleHelper />
      <RailBookAiWidget />
    </LanguageProvider>
  );
}

describe("RailBook BD — Phase 15 RailBook AI Chat Widget Tests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("1. renders launcher and opens/closes chat panel", () => {
    renderWidget();
    const launcher = screen.getByRole("button", {
      name: /Open RailBook AI Assistant/i,
    });
    expect(launcher).toBeInTheDocument();

    fireEvent.click(launcher);
    const dialog = screen.getByRole("region", { name: /RailBook AI/i });
    expect(dialog).toBeInTheDocument();
    expect(dialog.className).toContain("w-[calc(100vw-2rem)]");

    fireEvent.click(
      screen.getAllByRole("button", { name: /Close AI Assistant/i })[0]
    );
    expect(
      screen.queryByRole("region", { name: /RailBook AI/i })
    ).not.toBeInTheDocument();
  });

  it("2. sends message, shows loading state, and renders assistant reply", async () => {
    let resolvePromise!: (val: unknown) => void;
    mockSendAiChatApi.mockReturnValue(
      new Promise((resolve) => {
        resolvePromise = resolve;
      })
    );

    renderWidget();
    fireEvent.click(
      screen.getByRole("button", { name: /Open RailBook AI Assistant/i })
    );

    const input = screen.getByPlaceholderText(/Ask RailBook AI/i);
    fireEvent.change(input, { target: { value: "How do I book a train?" } });
    fireEvent.click(screen.getByRole("button", { name: /Send message/i }));

    expect(screen.getByText(/RailBook AI is thinking/i)).toBeInTheDocument();

    resolvePromise({
      reply: "Search trains on the homepage and select your seats.",
      model: "gemini-2.5-flash",
      toolsUsed: [],
      disclaimer: "Demo disclaimer",
    });

    await waitFor(() => {
      expect(
        screen.getByText(
          "Search trains on the homepage and select your seats."
        )
      ).toBeInTheDocument();
    });
  });

  it("3. displays error state and supports Retry", async () => {
    mockSendAiChatApi
      .mockRejectedValueOnce(new Error("AI service unavailable"))
      .mockResolvedValueOnce({
        reply: "Recovered response!",
        model: "gemini-2.5-flash",
        toolsUsed: [],
        disclaimer: "",
      });

    renderWidget();
    fireEvent.click(
      screen.getByRole("button", { name: /Open RailBook AI Assistant/i })
    );

    fireEvent.click(screen.getByText("How do I book a train ticket?"));

    await waitFor(() => {
      expect(screen.getByText("AI service unavailable")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Retry/i }));

    await waitFor(() => {
      expect(screen.getByText("Recovered response!")).toBeInTheDocument();
    });
  });

  it("4. switches between English and Bangla translations", () => {
    renderWidget();
    fireEvent.click(screen.getByText("SwitchLang"));

    fireEvent.click(
      screen.getByRole("button", { name: /RailBook AI সহকারী খুলুন/i })
    );

    expect(
      screen.getByText(/আসসালামু আলাইকুম! আমি RailBook AI।/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText("ঢাকা থেকে চট্টগ্রামের ট্রেন খুঁজে দিন।")
    ).toBeInTheDocument();
  });
});
