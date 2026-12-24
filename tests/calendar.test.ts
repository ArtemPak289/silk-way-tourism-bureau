import { describe, expect, test } from 'vitest';
import {
  MONTH_NAMES,
  WEEKDAY_LABELS,
  buildMonthGrid,
  getInitialCalendarMonth,
  mapBookingsByDate,
  parseIsoDate,
  shiftMonth,
  toIsoDate,
} from '../src/utils/calendar.ts';
import type { Tour } from '../src/types/index.ts';

function makeTour(overrides: Partial<Tour> & Pick<Tour, 'id' | 'date' | 'time' | 'title'>): Tour {
  return {
    category: 'cultural',
    type: 'excursion',
    location: 'Samarkand',
    duration: '6 hours',
    price: 50,
    totalSeats: 12,
    bookedSeats: 4,
    guide: 'Dilnoza',
    rating: 4.8,
    image: 'tour.jpg',
    shortDescription: 'Short',
    description: 'Full',
    meetingPoint: 'Station',
    highlights: [],
    schedule: [],
    ...overrides,
  };
}

describe('calendar utils', () => {
  test('exposes month names and Monday-first weekday labels', () => {
    expect(MONTH_NAMES).toHaveLength(12);
    expect(WEEKDAY_LABELS[0]).toBe('Mon');
    expect(WEEKDAY_LABELS[6]).toBe('Sun');
  });

  test('parseIsoDate and toIsoDate convert dates accurately', () => {
    expect(parseIsoDate('2026-12-14')).toEqual({ year: 2026, month: 11, day: 14 });
    expect(parseIsoDate('bad')).toBeNull();
    expect(parseIsoDate('2026-15-01')).toBeNull();
    expect(parseIsoDate(null)).toBeNull();
    expect(toIsoDate(2026, 0, 5)).toBe('2026-01-05');
  });

  test('shiftMonth handles year transitions cleanly', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth(2027, 0, -1)).toEqual({ year: 2026, month: 11 });
  });

  test('buildMonthGrid produces complete 7-column calendar cells and marks today', () => {
    const cells = buildMonthGrid(2026, 11, '2026-12-10');
    expect(cells.length % 7).toBe(0);
    expect(cells.filter((c) => c.inCurrentMonth)).toHaveLength(31);
    const todayCell = cells.find((c) => c.isoDate === '2026-12-10');
    expect(todayCell?.isToday).toBe(true);
  });

  test('mapBookingsByDate groups and sorts bookings by date and tour time', () => {
    const toursById: Record<string, Tour> = {
      t1: makeTour({ id: 't1', date: '2026-12-14', time: '14:00', title: 'Late' }),
      t2: makeTour({ id: 't2', date: '2026-12-14', time: '08:00', title: 'Early' }),
    };
    const map = mapBookingsByDate(
      [
        { bookingId: 'b1', tourId: 't1', seats: 1, fullName: 'A', email: 'a@x.com', phone: '1234567' },
        { bookingId: 'b2', tourId: 't2', seats: 2, fullName: 'B', email: 'b@x.com', phone: '1234567' },
        { bookingId: 'b3', tourId: 'missing', seats: 1, fullName: 'C', email: 'c@x.com', phone: '1234567' },
      ],
      toursById,
    );
    expect(map['2026-12-14'].map((b) => b.bookingId)).toEqual(['b2', 'b1']);
  });

  test('getInitialCalendarMonth selects earliest booking, earliest tour, or fallback date', () => {
    const toursById = {
      t1: { id: 't1', date: '2027-01-15' },
      t2: { id: 't2', date: '2026-12-20' },
    };
    expect(
      getInitialCalendarMonth([{ tourId: 't1' }], toursById),
    ).toEqual({ year: 2027, month: 0, selectedDate: '2027-01-15' });

    expect(getInitialCalendarMonth([], toursById)).toEqual({
      year: 2026,
      month: 11,
      selectedDate: '2026-12-20',
    });

    const fallback = getInitialCalendarMonth([], {}, new Date(2026, 5, 10));
    expect(fallback).toEqual({ year: 2026, month: 5, selectedDate: '2026-06-10' });
  });
});
