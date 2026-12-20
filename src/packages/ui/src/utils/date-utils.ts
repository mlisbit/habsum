// Date#getTimezoneOffset convention: UTC = local time + offset.
function toDateKey(date: Date, tzOffsetMinutes: number): string {
  const shifted = new Date(date.getTime() - tzOffsetMinutes * 60_000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function fromDateKey(dateKey: string, tzOffsetMinutes: number): Date {
  const match = dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error(`Invalid date key: "${dateKey}"`);
  return new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) + tzOffsetMinutes * 60_000,
  );
}

/**
 * Converts a calendar date key (YYYY-MM-DD) to a localized label ("Today", or weekday + date).
 *
 * When `today` is omitted it is inferred from "now" in `tzOffsetMinutes`.
 */
export function formatHumanDate(dateKey: string, tzOffsetMinutes: number, today?: string): string {
  const todayKey = today ?? toDateKey(new Date(), tzOffsetMinutes);
  if (dateKey === todayKey) return 'Today';

  const currentYear = new Date().getFullYear();
  const d = fromDateKey(dateKey, tzOffsetMinutes);
  const includeYear = d.getFullYear() !== currentYear;

  const fmt = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' as const } : {}),
  });
  return fmt.format(d);
}
