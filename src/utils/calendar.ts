import type {
  CalendarCell,
  CalendarState,
  EnrichedBooking,
  ParsedIsoDate,
  Registration,
  Tour,
} from '../types/index.ts';

/**
 * Pure calendar calculation utilities for displaying registered tours.
 */

export const MONTH_NAMES: readonly string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAY_LABELS: readonly string[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function parseIsoDate(isoDate: string | null | undefined): ParsedIsoDate | null {
  if (typeof isoDate !== 'string') {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) {
    return null;
  }
  return { year, month, day };
}

export function toIsoDate(year: number, month: number, day: number): string {
  const yyyy = String(year).padStart(4, '0');
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const date = new Date(Date.UTC(year, month + delta, 1));
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
  };
}

export function buildMonthGrid(year: number, month: number, todayIso: string | null = null): CalendarCell[] {
  const now = new Date();
  const resolvedToday = todayIso || toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  const firstDayOfMonth = new Date(Date.UTC(year, month, 1));
  // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const dayNumber = i - startOffset + 1;
    const cellDate = new Date(Date.UTC(year, month, dayNumber));
    const cellYear = cellDate.getUTCFullYear();
    const cellMonth = cellDate.getUTCMonth();
    const cellDay = cellDate.getUTCDate();
    const isoDate = toIsoDate(cellYear, cellMonth, cellDay);

    cells.push({
      isoDate,
      day: cellDay,
      inCurrentMonth: cellMonth === month && cellYear === year,
      isToday: isoDate === resolvedToday,
    });
  }

  return cells;
}

export function mapBookingsByDate(
  registrations: readonly Registration[] = [],
  toursById: Record<string, Tour> = {},
): Record<string, EnrichedBooking[]> {
  const map: Record<string, EnrichedBooking[]> = {};

  registrations.forEach((booking) => {
    const tour = toursById[booking.tourId];
    if (!tour || !tour.date) {
      return;
    }
    if (!map[tour.date]) {
      map[tour.date] = [];
    }
    map[tour.date].push({
      ...booking,
      tour,
    });
  });

  Object.keys(map).forEach((dateKey) => {
    map[dateKey].sort((a, b) => (a.tour.time || '').localeCompare(b.tour.time || ''));
  });

  return map;
}

export function getInitialCalendarMonth(
  registrations: readonly Pick<Registration, 'tourId'>[] = [],
  toursById: Record<string, Pick<Tour, 'id' | 'date'>> = {},
  fallbackDate: Date = new Date(),
): CalendarState {
  const bookedDates = registrations
    .map((booking) => toursById[booking.tourId]?.date)
    .filter((date): date is string => Boolean(date))
    .sort();

  const tourDates = Object.values(toursById)
    .map((tour) => tour.date)
    .filter((date): date is string => Boolean(date))
    .sort();

  const targetIso = bookedDates[0] || tourDates[0];
  const parsed = parseIsoDate(targetIso);

  if (parsed && targetIso) {
    return {
      year: parsed.year,
      month: parsed.month,
      selectedDate: targetIso,
    };
  }

  return {
    year: fallbackDate.getFullYear(),
    month: fallbackDate.getMonth(),
    selectedDate: toIsoDate(fallbackDate.getFullYear(), fallbackDate.getMonth(), fallbackDate.getDate()),
  };
}
