import type { OperatingDay } from '../constants/railway.js';

const DHAKA_TIMEZONE = 'Asia/Dhaka';

const WEEKDAY_MAP: Record<string, OperatingDay> = {
  Saturday: 'Saturday',
  Sunday: 'Sunday',
  Monday: 'Monday',
  Tuesday: 'Tuesday',
  Wednesday: 'Wednesday',
  Thursday: 'Thursday',
  Friday: 'Friday',
};

/**
 * Returns today's calendar date (YYYY-MM-DD) in Asia/Dhaka (UTC+6).
 */
export function getTodayDhakaDateString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: DHAKA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * Validates YYYY-MM-DD as a real calendar date (e.g. rejects 2026-02-30).
 */
export function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/**
 * Returns true if `dateStr` (YYYY-MM-DD) is strictly before today in Asia/Dhaka.
 */
export function isPastDhakaDate(
  dateStr: string,
  now: Date = new Date()
): boolean {
  return dateStr < getTodayDhakaDateString(now);
}

/**
 * Resolves the day of the week in Asia/Dhaka for a YYYY-MM-DD date string.
 * Uses noon +06:00 to avoid any midnight boundary shifts.
 */
export function getDhakaOperatingDay(dateStr: string): OperatingDay {
  const anchor = new Date(`${dateStr}T12:00:00+06:00`);
  const weekday = new Intl.DateTimeFormat('en-US', {
    timeZone: DHAKA_TIMEZONE,
    weekday: 'long',
  }).format(anchor);

  const mapped = WEEKDAY_MAP[weekday];
  if (!mapped) {
    throw new Error(`Unable to resolve operating day for ${dateStr}`);
  }
  return mapped;
}

/**
 * Converts a YYYY-MM-DD date string to start/end UTC Date instants in Asia/Dhaka.
 */
export function getDhakaDayBounds(dateStr: string): {
  start: Date;
  end: Date;
} {
  return {
    start: new Date(`${dateStr}T00:00:00.000+06:00`),
    end: new Date(`${dateStr}T23:59:59.999+06:00`),
  };
}

/**
 * Determines whether a HH:mm -> HH:mm schedule crosses midnight (overnight).
 */
export function isOvernightSchedule(
  departureTime: string,
  arrivalTime: string
): boolean {
  return arrivalTime < departureTime;
}
