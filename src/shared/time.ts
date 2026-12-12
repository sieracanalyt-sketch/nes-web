/** Europe/Madrid calendar helpers. All NES week rules run on Madrid wall-clock time. */
export const TZ = 'Europe/Madrid';

export type MadridParts = { y: number; m: number; d: number; hour: number; minute: number; isoDow: number };

const fmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  weekday: 'short',
  hourCycle: 'h23',
});
const DOW: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

export function madridParts(at: Date): MadridParts {
  const p = Object.fromEntries(fmt.formatToParts(at).map((x) => [x.type, x.value]));
  return {
    y: Number(p.year),
    m: Number(p.month),
    d: Number(p.day),
    hour: Number(p.hour),
    minute: Number(p.minute),
    isoDow: DOW[p.weekday as string] ?? 1,
  };
}

/** Days since epoch of a calendar date (no time zone involved). */
export const dayNumber = (y: number, m: number, d: number) => Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);

export function dayNumberFromIso(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return dayNumber(y, m, d);
}

/** Madrid offset from UTC in minutes at a given instant (60 in winter, 120 in summer). */
function madridOffsetMinutes(at: Date): number {
  const p = madridParts(at);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.hour, p.minute);
  return Math.round((asUtc - Math.floor(at.getTime() / 60_000) * 60_000) / 60_000);
}

/** The instant of Madrid wall-clock `hour:00` on the given day number. DST-safe. */
export function madridInstant(day: number, hour = 0): Date {
  const guess = new Date(day * 86_400_000 + hour * 3_600_000);
  const off1 = madridOffsetMinutes(guess);
  const first = new Date(guess.getTime() - off1 * 60_000);
  const off2 = madridOffsetMinutes(first);
  return off1 === off2 ? first : new Date(guess.getTime() - off2 * 60_000);
}
