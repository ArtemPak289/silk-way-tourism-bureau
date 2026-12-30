import { describe, expect, test, vi } from 'vitest';
import { STORAGE_KEY, createStore, getDefaultFilters } from '../src/services/store.ts';
import type { AppData } from '../src/types/index.ts';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => (map.has(key) ? (map.get(key) ?? null) : null),
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
  };
}

const FIXTURE_DATA: AppData = {
  bureau: {
    name: 'Silk Way Bureau',
    foundedYear: 2014,
    licenseNumber: 'UZ-TB-2026-0419',
    mission: 'Connecting travelers.',
    aboutParagraphs: [],
    highlights: [],
    stats: [],
    guides: [],
    slides: [],
    offices: [
      {
        id: 'office-1',
        name: 'Tashkent',
        address: '107B Amir Temur Ave',
        phone: '+998712384510',
        email: 'hello@silkwaybureau.uz',
        hours: '09:00-19:00',
        lat: 41.3385,
        lng: 69.2846,
      },
      {
        id: 'office-2',
        name: 'Samarkand',
        address: '14 Registan St',
        phone: '+998662351890',
        email: 'samarkand@silkwaybureau.uz',
        hours: '08:30-19:30',
        lat: 39.6542,
        lng: 66.9757,
      },
    ],
    defaultRegistrations: [
      {
        bookingId: 'DEF-1',
        tourId: 't1',
        seats: 2,
        fullName: 'Guest',
        email: 'guest@example.com',
        phone: '+998901234567',
      },
    ],
  },
  tours: [
    {
      id: 't1',
      title: 'Samarkand',
      category: 'cultural',
      type: 'excursion',
      location: 'Samarkand',
      date: '2026-12-14',
      time: '08:00',
      duration: '8h',
      totalSeats: 10,
      bookedSeats: 5,
      price: 80,
      guide: 'Dilnoza',
      rating: 4.9,
      image: 'a.jpg',
      shortDescription: 'Short',
      description: 'Full',
      meetingPoint: 'Station',
      highlights: [],
      schedule: [],
    },
    {
      id: 't2',
      title: 'Sold Out',
      category: 'cultural',
      type: 'excursion',
      location: 'Khiva',
      date: '2026-12-15',
      time: '09:00',
      duration: '6h',
      totalSeats: 5,
      bookedSeats: 5,
      price: 40,
      guide: 'Dilnoza',
      rating: 4.8,
      image: 'b.jpg',
      shortDescription: 'Short',
      description: 'Full',
      meetingPoint: 'Gate',
      highlights: [],
      schedule: [],
    },
  ],
  gallery: [
    {
      id: 'g1',
      title: 'Registan',
      location: 'Samarkand',
      category: 'architecture',
      orientation: 'panorama',
      originalWidth: 960,
      originalHeight: 400,
      url: 'r.jpg',
      caption: 'Panorama',
    },
  ],
};

describe('store service', () => {
  test('getDefaultFilters returns clean default state', () => {
    expect(getDefaultFilters()).toMatchObject({
      category: 'all',
      page: 1,
      pageSize: 10,
    });
  });

  test('setData seeds default registrations, calculates seat metrics, and notifies subscribers', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.setData(FIXTURE_DATA);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getState().loaded).toBe(true);
    expect(store.getState().registrations).toHaveLength(1);
    expect(store.getTourById('t1')?.title).toBe('Samarkand');
    expect(store.getTourById('missing')).toBeNull();
    expect(store.getTourMetrics('missing')).toBeNull();
    expect(store.getTourMetrics('t1')).toMatchObject({
      totalSeats: 10,
      bookedSeats: 7,
      freeSeats: 3,
      userSeats: 2,
    });

    unsubscribe();
    store.setSelectedOffice('office-2');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getState().selectedOfficeId).toBe('office-2');
  });

  test('a corrupt record cannot hide valid bookings or inflate available seats', () => {
    const valid = { bookingId: 'A', tourId: 't1', seats: 1, fullName: 'Sam', email: 's@example.org', phone: '1234' };
    const store = createStore(createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        registrations: [null, { ...valid, seats: -5 }, valid, valid, { ...valid, bookingId: 'B', seats: 500 }],
        galleryFitMode: 'invalid',
      }),
    }));
    store.setData(FIXTURE_DATA);
    expect(store.getState().registrations).toEqual([valid]);
    expect(store.getState().galleryState.fitMode).toBe('cover');
  });

  test('setData restores persisted state and recovers from corrupt JSON', () => {
    const validStorage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        registrations: [
          {
            bookingId: 'PERS-1',
            tourId: 't1',
            seats: 1,
            fullName: 'Guest',
            email: 'guest@example.com',
            phone: '+998901234567',
          },
        ],
        galleryFitMode: 'contain',
        galleryPosition: 'top',
      }),
    });
    const store = createStore(validStorage);
    store.setData(FIXTURE_DATA);

    expect(store.getState().registrations[0].bookingId).toBe('PERS-1');
    expect(store.getState().galleryState.fitMode).toBe('contain');
    expect(store.getState().galleryState.objectPosition).toBe('top');

    const corruptStorage = createMemoryStorage({ [STORAGE_KEY]: '{invalid-json' });
    const store2 = createStore(corruptStorage);
    store2.setData(FIXTURE_DATA);
    expect(store2.getState().registrations[0].bookingId).toBe('DEF-1');
  });

  test('registerForTour and cancelRegistration update live seat counts and enforce seat limits', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    store.setData(FIXTURE_DATA);

    const booking = store.registerForTour('t1', {
      fullName: 'Dilshod',
      email: 'dilshod@example.com',
      phone: '+998901112233',
      seats: 2,
      notes: 'Window seat',
    });

    expect(booking.seats).toBe(2);
    expect(store.getBookingsForTour('t1')).toHaveLength(2);
    expect(store.getTourMetrics('t1')?.freeSeats).toBe(1);
    expect(store.getRegistrationsByTourId().t1).toBe(4);

    // Overbooking throws ValidationError
    expect(() =>
      store.registerForTour('t1', {
        fullName: 'Dilshod',
        email: 'dilshod@example.com',
        phone: '+998901112233',
        seats: 3,
      }),
    ).toThrow('available seat');

    // Missing tour throws ValidationError
    expect(() =>
      store.registerForTour('unknown', {
        fullName: 'Dilshod',
        email: 'dilshod@example.com',
        phone: '+998901112233',
        seats: 1,
      }),
    ).toThrow('not found');

    const cancelled = store.cancelRegistration(booking.bookingId);
    expect(cancelled?.bookingId).toBe(booking.bookingId);
    expect(store.getTourMetrics('t1')?.freeSeats).toBe(3);
    expect(store.cancelRegistration('nonexistent')).toBeNull();
  });

  test('filter, schedule, gallery, and calendar state updaters work as expected', () => {
    const store = createStore(null);
    store.setData(FIXTURE_DATA);

    store.updateFilters({ page: 2 });
    expect(store.getState().filters.page).toBe(2);

    store.updateFilters({ category: 'cultural', pageSize: 50 });
    expect(store.getState().filters.page).toBe(1);
    expect(store.getState().filters.pageSize).toBe(10);

    store.resetFilters();
    expect(store.getState().filters.category).toBe('all');

    store.updateScheduleFilter({ search: 'samarkand', category: 'cultural' });
    expect(store.getState().scheduleFilter).toEqual({ search: 'samarkand', category: 'cultural' });

    store.updateGalleryState({ fitMode: 'fill', category: 'nature' });
    expect(store.getState().galleryState.fitMode).toBe('fill');

    store.updateCalendarState({ year: 2027, month: 0, selectedDate: '2027-01-05' });
    expect(store.getState().calendarState).toEqual({
      year: 2027,
      month: 0,
      selectedDate: '2027-01-05',
    });
  });
});
