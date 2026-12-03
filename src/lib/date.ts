const DHAKA_TZ = "Asia/Dhaka";

/**
 * Returns today's YYYY-MM-DD calendar date in Asia/Dhaka (UTC+6).
 */
export function getTodayDhakaDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DHAKA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Returns tomorrow's YYYY-MM-DD calendar date in Asia/Dhaka (UTC+6).
 */
export function getTomorrowDhakaDate(now: Date = new Date()): string {
  const todayStr = getTodayDhakaDate(now);
  const [y, m, d] = todayStr.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1, 12, 0, 0));
  return next.toISOString().split("T")[0];
}

export function formatDurationMinutes(
  minutes: number,
  lang: "en" | "bn"
): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (lang === "bn") {
    return `${hrs} ঘণ্টা ${mins} মি.`;
  }
  return `${hrs}h ${mins}m`;
}
