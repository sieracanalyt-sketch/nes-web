import { dayNumber, dayNumberFromIso, madridInstant, madridParts } from '@/shared/time';

export type Cohort = { id: string; name: string; starts_on: string; weeks: number };

/** Cohort week (1-based) for an instant. 0 = before the start. Weeks start Monday 00:00 Madrid. */
export function weekOf(startsOn: string, at: Date): number {
  const p = madridParts(at);
  const diff = dayNumber(p.y, p.m, p.d) - dayNumberFromIso(startsOn);
  return diff < 0 ? 0 : Math.floor(diff / 7) + 1;
}

/** Monday 00:00 Madrid that opens a cohort week. */
export function weekStart(startsOn: string, week: number): Date {
  return madridInstant(dayNumberFromIso(startsOn) + (week - 1) * 7, 0);
}

/** Instant of Madrid wall-clock `hour:00` on ISO weekday `isoDow` (1 = Mon) of a cohort week. */
export function weekMoment(startsOn: string, week: number, isoDow: number, hour: number): Date {
  return madridInstant(dayNumberFromIso(startsOn) + (week - 1) * 7 + (isoDow - 1), hour);
}

/** Monday goal: editable all of Monday. In week 1 it stays open all week (it's typed during kickoff). */
export function isGoalEditable(startsOn: string, week: number, at: Date): boolean {
  if (weekOf(startsOn, at) !== week) return false;
  if (week === 1) return true;
  return madridParts(at).isoDow === 1;
}

/** Sunday close for `week`: opens Sunday 18:00, closes next Monday 12:00 (Madrid). */
export function isSundayCloseOpen(startsOn: string, week: number, at: Date): boolean {
  const opens = weekMoment(startsOn, week, 7, 18);
  const closes = weekMoment(startsOn, week + 1, 1, 12);
  return at >= opens && at < closes;
}

/** Which week's Sunday close is open right now, if any. */
export function openSundayCloseWeek(startsOn: string, at: Date): number | null {
  const w = weekOf(startsOn, at);
  if (w >= 1 && isSundayCloseOpen(startsOn, w, at)) return w;
  if (w >= 2 && isSundayCloseOpen(startsOn, w - 1, at)) return w - 1;
  return null;
}

/** Next weekly call instant from a fixed weekday/time slot. */
export function nextCall(callWeekday: number, callTime: string, at: Date): Date {
  const p = madridParts(at);
  const today = dayNumber(p.y, p.m, p.d);
  const [hh, mm] = callTime.split(':').map(Number);
  for (let i = 0; i < 8; i++) {
    const day = today + i;
    const dow = ((p.isoDow - 1 + i) % 7) + 1;
    if (dow !== callWeekday) continue;
    const t = new Date(madridInstant(day, hh).getTime() + (mm || 0) * 60_000);
    if (t > at) return t;
  }
  return at;
}
