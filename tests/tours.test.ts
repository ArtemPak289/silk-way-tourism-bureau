import { describe, expect, test } from 'vitest';
import {
  MAX_PAGE_SIZE,
  buildRegistrationsByTourId,
  filterTours,
  getSeatMetrics,
  groupToursByDate,
  paginateItems,
  sortTours,
  validateRegistrationInput,
} from '../src/utils/tours.ts';
import type { Tour } from '../src/types/index.ts';

const SAMPLE_TOURS: Tour[] = [
  {
    id: 't1',
    title: 'Samarkand Heritage',
    category: 'cultural',
    type: 'excursion',
    location: 'Samarkand',
    date: '2026-12-14',
    time: '08:00',
    duration: '8h',
    price: 85,
    totalSeats: 16,
    bookedSeats: 10,
    guide: 'Dilnoza',
    rating: 4.9,
    image: 'a.jpg',
    shortDescription: 'Registan tour',
    description: 'Detailed historical walk',
    meetingPoint: 'Station',
    highlights: [],
    schedule: [],
  },
  {
    id: 't2',
    title: 'Chimgan Hike',
    category: 'nature',
    type: 'excursion',
    location: 'Chimgan',
    date: '2026-12-16',
    time: '09:00',
    duration: '6h',
    price: 50,
    totalSeats: 10,
    bookedSeats: 8,
    guide: 'Timur',
    rating: 4.7,
    image: 'b.jpg',
    shortDescription: 'Alpine ridge',
    description: 'Mountain views',
    meetingPoint: 'Office',
    highlights: [],
    schedule: [],
  },
  {
    id: 't3',
    title: 'Lantern Festival',
    category: 'events',
    type: 'event',
    location: 'Tashkent',
    date: '2026-12-14',
    time: '19:00',
    duration: '3h',
    price: 35,
    totalSeats: 12,
    bookedSeats: 12,
    guide: 'Madina',
    rating: 5.0,
    image: 'c.jpg',
    shortDescription: 'Evening concert',
    description: 'Classical music',
    meetingPoint: 'Courtyard',
    highlights: [],
    schedule: [],
  },
];

describe('tours utils', () => {
  test('getSeatMetrics calculates total, booked, free seats, occupancy, and status', () => {
    expect(getSeatMetrics(SAMPLE_TOURS[0], 2)).toEqual({
      totalSeats: 16,
      bookedSeats: 12,
      freeSeats: 4,
      userSeats: 2,
      occupancyPercent: 75,
      status: 'available',
    });

    expect(getSeatMetrics(SAMPLE_TOURS[1], 0)).toMatchObject({
      freeSeats: 2,
      status: 'limited',
    });

    expect(getSeatMetrics(SAMPLE_TOURS[2], 0)).toMatchObject({
      freeSeats: 0,
      occupancyPercent: 100,
      status: 'soldout',
    });
  });

  test('buildRegistrationsByTourId aggregates user seats per tour', () => {
    const map = buildRegistrationsByTourId([
      { tourId: 't1', seats: 2 },
      { tourId: 't1', seats: 1 },
      { tourId: 't2', seats: 1 },
    ]);
    expect(map).toEqual({ t1: 3, t2: 1 });
  });

  test('filterTours filters by search, category, type, availability, and maxPrice', () => {
    const regMap = { t1: 2 };

    expect(filterTours(SAMPLE_TOURS, { category: 'cultural' }, regMap)).toHaveLength(1);
    expect(filterTours(SAMPLE_TOURS, { type: 'event' }, regMap)).toHaveLength(1);
    expect(filterTours(SAMPLE_TOURS, { availability: 'available' }, regMap)).toHaveLength(2);
    expect(filterTours(SAMPLE_TOURS, { availability: 'soldout' }, regMap)).toHaveLength(1);
    expect(filterTours(SAMPLE_TOURS, { availability: 'registered' }, regMap)).toHaveLength(1);
    expect(filterTours(SAMPLE_TOURS, { maxPrice: '50' }, regMap)).toHaveLength(2);
    expect(filterTours(SAMPLE_TOURS, { search: 'registan' }, regMap)).toHaveLength(1);
    expect(filterTours(SAMPLE_TOURS, { search: 'nonexistent' }, regMap)).toHaveLength(0);
  });

  test('sortTours supports all sort criteria', () => {
    expect(sortTours(SAMPLE_TOURS, 'date-asc').map((t) => t.id)).toEqual(['t1', 't3', 't2']);
    expect(sortTours(SAMPLE_TOURS, 'date-desc').map((t) => t.id)).toEqual(['t2', 't3', 't1']);
    expect(sortTours(SAMPLE_TOURS, 'price-asc').map((t) => t.id)).toEqual(['t3', 't2', 't1']);
    expect(sortTours(SAMPLE_TOURS, 'price-desc').map((t) => t.id)).toEqual(['t1', 't2', 't3']);
    expect(sortTours(SAMPLE_TOURS, 'seats-desc').map((t) => t.id)).toEqual(['t1', 't2', 't3']);
    expect(sortTours(SAMPLE_TOURS, 'seats-asc').map((t) => t.id)).toEqual(['t3', 't2', 't1']);
    expect(sortTours(SAMPLE_TOURS, 'rating-desc').map((t) => t.id)).toEqual(['t3', 't1', 't2']);
    expect(sortTours(SAMPLE_TOURS, 'title-asc').map((t) => t.id)).toEqual(['t2', 't3', 't1']);
  });

  test('paginateItems caps page size at MAX_PAGE_SIZE (10) and slices pages accurately', () => {
    const items = Array.from({ length: 24 }, (_, idx) => idx + 1);
    const page1 = paginateItems(items, 1, 25);
    expect(page1.pageSize).toBe(MAX_PAGE_SIZE);
    expect(page1.items).toHaveLength(10);
    expect(page1.totalPages).toBe(3);
    expect(page1.startIndex).toBe(1);
    expect(page1.endIndex).toBe(10);

    const page3 = paginateItems(items, 99, 10);
    expect(page3.currentPage).toBe(3);
    expect(page3.items).toHaveLength(4);
    expect(page3.startIndex).toBe(21);
    expect(page3.endIndex).toBe(24);

    const empty = paginateItems([], 1, 10);
    expect(empty.startIndex).toBe(0);
    expect(empty.totalPages).toBe(1);
  });

  test('validateRegistrationInput validates name, email, phone, seats, and soldout tours', () => {
    const ok = validateRegistrationInput(
      { fullName: 'Azizbek', email: 'aziz@example.com', phone: '+998901234567', seats: 2 },
      4,
    );
    expect(ok.valid).toBe(true);

    const overbooked = validateRegistrationInput(
      { fullName: 'A', email: 'bad', phone: '123', seats: 6 },
      4,
    );
    expect(overbooked.valid).toBe(false);
    expect(overbooked.errors).toHaveLength(4);

    const soldOut = validateRegistrationInput(
      { fullName: 'Azizbek', email: 'aziz@example.com', phone: '+998901234567', seats: 1 },
      0,
    );
    expect(soldOut.valid).toBe(false);
    expect(soldOut.errors[0]).toContain('sold out');
  });

  test('groupToursByDate groups departures chronologically by ISO date', () => {
    const grouped = groupToursByDate(SAMPLE_TOURS);
    expect(grouped).toHaveLength(2);
    expect(grouped[0].date).toBe('2026-12-14');
    expect(grouped[0].tours).toHaveLength(2);
    expect(grouped[1].date).toBe('2026-12-16');
  });
});
