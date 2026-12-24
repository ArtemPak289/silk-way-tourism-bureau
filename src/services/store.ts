import {
  MAX_PAGE_SIZE,
  buildRegistrationsByTourId,
  getSeatMetrics,
  validateRegistrationInput,
} from '../utils/tours.ts';
import { getInitialCalendarMonth } from '../utils/calendar.ts';
import type {
  AppData,
  AppState,
  CalendarState,
  GalleryFitMode,
  GalleryObjectPosition,
  GalleryState,
  Registration,
  RegistrationInput,
  ResolvedTourFilters,
  ScheduleFilter,
  SeatMetrics,
  StorageLike,
  Store,
  StoreListener,
  Tour,
} from '../types/index.ts';

export const STORAGE_KEY = 'silk_way_bureau_state_v1';

interface PersistedPayload {
  registrations?: Registration[];
  galleryFitMode?: GalleryFitMode;
  galleryPosition?: GalleryObjectPosition;
}

export function getDefaultFilters(): ResolvedTourFilters {
  return {
    search: '',
    category: 'all',
    type: 'all',
    availability: 'all',
    maxPrice: 'all',
    sortBy: 'date-asc',
    page: 1,
    pageSize: MAX_PAGE_SIZE,
  };
}

function readPersistedState(storage: StorageLike): PersistedPayload | null {
  if (!storage || typeof storage.getItem !== 'function') {
    return null;
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as PersistedPayload) : null;
  } catch {
    return null;
  }
}

function writePersistedState(storage: StorageLike, payload: PersistedPayload): boolean {
  if (!storage || typeof storage.setItem !== 'function') {
    return false;
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function createStore(storage: StorageLike = globalThis.localStorage): Store {
  const listeners = new Set<StoreListener>();

  const state: AppState = {
    bureau: null,
    tours: [],
    toursById: {},
    gallery: [],
    registrations: [],
    filters: getDefaultFilters(),
    scheduleFilter: {
      search: '',
      category: 'all',
    },
    galleryState: {
      fitMode: 'cover',
      objectPosition: 'center',
      category: 'all',
      search: '',
    },
    calendarState: {
      year: 2026,
      month: 11,
      selectedDate: null,
    },
    selectedOfficeId: null,
    loaded: false,
  };

  function notify(): void {
    listeners.forEach((listener) => listener(state));
  }

  function persist(): void {
    writePersistedState(storage, {
      registrations: state.registrations,
      galleryFitMode: state.galleryState.fitMode,
      galleryPosition: state.galleryState.objectPosition,
    });
  }

  const store: Store = {
    getState(): AppState {
      return state;
    },

    subscribe(listener: StoreListener): () => boolean {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    setData({ bureau, tours, gallery }: AppData): void {
      state.bureau = bureau;
      state.tours = Array.isArray(tours) ? tours : [];
      state.toursById = state.tours.reduce<Record<string, Tour>>((acc, tour) => {
        acc[tour.id] = tour;
        return acc;
      }, {});
      state.gallery = Array.isArray(gallery) ? gallery : [];

      const persisted = readPersistedState(storage);
      if (persisted && Array.isArray(persisted.registrations)) {
        state.registrations = persisted.registrations.filter((item) => Boolean(state.toursById[item.tourId]));
      } else if (bureau && Array.isArray(bureau.defaultRegistrations)) {
        state.registrations = bureau.defaultRegistrations.filter((item) => Boolean(state.toursById[item.tourId]));
      } else {
        state.registrations = [];
      }

      if (persisted?.galleryFitMode) {
        state.galleryState.fitMode = persisted.galleryFitMode;
      }
      if (persisted?.galleryPosition) {
        state.galleryState.objectPosition = persisted.galleryPosition;
      }

      state.calendarState = getInitialCalendarMonth(state.registrations, state.toursById);
      state.selectedOfficeId = bureau?.offices?.[0]?.id || null;
      state.loaded = true;
      persist();
      notify();
    },

    getRegistrationsByTourId(): Record<string, number> {
      return buildRegistrationsByTourId(state.registrations);
    },

    getTourById(tourId: string): Tour | null {
      return state.toursById[tourId] || null;
    },

    getTourMetrics(tourId: string): SeatMetrics | null {
      const tour = state.toursById[tourId];
      if (!tour) {
        return null;
      }
      const userMap = buildRegistrationsByTourId(state.registrations);
      return getSeatMetrics(tour, userMap[tourId] || 0);
    },

    getBookingsForTour(tourId: string): Registration[] {
      return state.registrations.filter((item) => item.tourId === tourId);
    },

    registerForTour(tourId: string, formData: RegistrationInput): Registration {
      const tour = state.toursById[tourId];
      if (!tour) {
        const err = new Error('Selected tour was not found.');
        err.name = 'ValidationError';
        throw err;
      }

      const metrics = store.getTourMetrics(tourId);
      const freeSeats = metrics ? metrics.freeSeats : 0;
      const validation = validateRegistrationInput(formData, freeSeats);
      if (!validation.valid) {
        const err = new Error(validation.errors.join(' '));
        err.name = 'ValidationError';
        throw err;
      }

      const booking: Registration = {
        bookingId: `SWB-${Date.now().toString(36).toUpperCase()}`,
        tourId,
        seats: Number(formData.seats),
        fullName: String(formData.fullName).trim(),
        email: String(formData.email).trim(),
        phone: String(formData.phone).trim(),
        notes: String(formData.notes || '').trim(),
        registeredAt: new Date().toISOString(),
      };

      state.registrations = [...state.registrations, booking];
      state.calendarState = {
        ...getInitialCalendarMonth([booking], state.toursById),
      };
      persist();
      notify();
      return booking;
    },

    cancelRegistration(bookingId: string): Registration | null {
      const existing = state.registrations.find((item) => item.bookingId === bookingId);
      if (!existing) {
        return null;
      }
      state.registrations = state.registrations.filter((item) => item.bookingId !== bookingId);
      persist();
      notify();
      return existing;
    },

    updateFilters(patch: Partial<ResolvedTourFilters>): void {
      const shouldResetPage = Object.keys(patch).some((key) => key !== 'page');
      const nextPageSize = patch.pageSize
        ? Math.min(MAX_PAGE_SIZE, Math.max(1, Number(patch.pageSize) || MAX_PAGE_SIZE))
        : state.filters.pageSize;

      state.filters = {
        ...state.filters,
        ...patch,
        pageSize: nextPageSize,
        page: shouldResetPage ? 1 : (patch.page || state.filters.page),
      };
      notify();
    },

    resetFilters(): void {
      state.filters = getDefaultFilters();
      notify();
    },

    updateScheduleFilter(patch: Partial<ScheduleFilter>): void {
      state.scheduleFilter = {
        ...state.scheduleFilter,
        ...patch,
      };
      notify();
    },

    updateGalleryState(patch: Partial<GalleryState>): void {
      state.galleryState = {
        ...state.galleryState,
        ...patch,
      };
      persist();
      notify();
    },

    updateCalendarState(patch: Partial<CalendarState>): void {
      state.calendarState = {
        ...state.calendarState,
        ...patch,
      };
      notify();
    },

    setSelectedOffice(officeId: string): void {
      state.selectedOfficeId = officeId;
      notify();
    },
  };

  return store;
}
