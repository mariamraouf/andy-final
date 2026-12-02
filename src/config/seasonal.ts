/**
 * When the site dresses up, and — more importantly — when it undresses.
 *
 * Andy asked for seasonal themes that go up ahead of each holiday and come
 * down afterwards. The hard part of that request is not putting decorations
 * up; it is taking them down. A site still wishing people a merry Christmas
 * in February looks neglected, and the only reliable way to avoid it is to
 * make removal automatic rather than a thing somebody has to remember during
 * the week they are least likely to be working.
 *
 * So a season is a window of dates, not a flag. Nothing is switched on or off
 * by hand and no deploy is needed at either end. Adding next year's holiday is
 * one entry in the array below.
 *
 * Windows are month-and-day only, so they repeat every year without edits.
 */

export type MonthDay = { month: number; day: number };

export type Season = {
  /** Stable id, also the value accepted by the ?season= preview parameter. */
  id: string;
  /** Shown in the greeting strip. Kept short: it sits above the whole site. */
  greeting: string;
  /** Decorative treatment to render. */
  decoration: "snow" | "none";
  /** Inclusive. Decorations appear at 00:00 on this day. */
  from: MonthDay;
  /** Exclusive. Decorations are gone at 00:00 on this day. */
  to: MonthDay;
};

/**
 * Ordered by first match wins, so overlapping windows resolve predictably.
 *
 * To add a holiday: add an entry. That is the whole job — no component needs
 * to change unless it wants a decoration style that does not exist yet.
 */
export const SEASONS: Season[] = [
  {
    id: "christmas",
    greeting: "Season's greetings from everyone at Cruzian",
    decoration: "snow",
    // Up on 1 December, down on the 26th — the day after, not weeks later.
    from: { month: 12, day: 1 },
    to: { month: 12, day: 26 },
  },
  {
    id: "new-year",
    greeting: "Happy New Year from everyone at Cruzian",
    decoration: "none",
    // Wraps across the year end; the comparison below handles that.
    from: { month: 12, day: 26 },
    to: { month: 1, day: 3 },
  },
];

/** Collapse a date to a comparable MMDD integer. */
const stamp = (month: number, day: number) => month * 100 + day;

/**
 * A window that ends in a lower number than it starts has wrapped around the
 * new year, and the test inverts: inside it means after the start OR before
 * the end, rather than both.
 */
export const isWithin = (date: Date, from: MonthDay, to: MonthDay): boolean => {
  const now = stamp(date.getMonth() + 1, date.getDate());
  const start = stamp(from.month, from.day);
  const end = stamp(to.month, to.day);
  return start <= end ? now >= start && now < end : now >= start || now < end;
};

/** The season in force on a given date, or null for most of the year. */
export const seasonFor = (date: Date): Season | null =>
  SEASONS.find((s) => isWithin(date, s.from, s.to)) ?? null;

/** Look up a season by id, for the ?season= preview parameter. */
export const seasonById = (id: string): Season | null =>
  SEASONS.find((s) => s.id === id) ?? null;
