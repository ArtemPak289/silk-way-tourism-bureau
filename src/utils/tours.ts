import type {
  PaginationResult,
  Registration,
  RegistrationInput,
  SeatMetrics,
  SeatStatus,
  SortOption,
  Tour,
  TourDateGroup,
  TourFilters,
  ValidationResult,
} from '../types/index.ts';

/**
 * Pure reusable helpers for tour seat calculations, filtering, sorting,
 * pagination (max 10 items per page), registration validation, and schedule grouping.
 */

export const MAX_PAGE_SIZE = 10;

export function getSeatMetrics(
  tour: Pick<Tour, 'totalSeats' | 'bookedSeats'>,
  userBookedSeats = 0,
): SeatMetrics {
  const totalSeats = Math.max(0, Number(tour.totalSeats) || 0);
  const baseBooked = Math.max(0, Number(tour.bookedSeats) || 0);
  const userSeats = Math.max(0, Number(userBookedSeats) || 0);
  const bookedSeats = Math.min(totalSeats, baseBooked + userSeats);
  const freeSeats = Math.max(0, totalSeats - bookedSeats);
  const occupancyPercent = totalSeats > 0 ? Math.round((bookedSeats / totalSeats) * 100) : 100;

  let status: SeatStatus = 'available';
  if (freeSeats === 0) {
    status = 'soldout';
  } else if (freeSeats <= 3) {
    status = 'limited';
  }

  return {
    totalSeats,
    bookedSeats,
    freeSeats,
    userSeats,
    occupancyPercent,
    status,
  };
}

export function buildRegistrationsByTourId(
  registrations: readonly Pick<Registration, 'tourId' | 'seats'>[] = [],
): Record<string, number> {
  return registrations.reduce<Record<string, number>>((acc, booking) => {
    const existing = acc[booking.tourId] || 0;
    acc[booking.tourId] = existing + (Number(booking.seats) || 0);
    return acc;
  }, {});
}

export function filterTours(
  tours: readonly Tour[] = [],
  filters: TourFilters = {},
  registrationsByTourId: Record<string, number> = {},
): Tour[] {
  const search = String(filters.search || '').trim().toLowerCase();
  const category = filters.category || 'all';
  const type = filters.type || 'all';
  const availability = filters.availability || 'all';
  const maxPrice = filters.maxPrice && filters.maxPrice !== 'all' ? Number(filters.maxPrice) : null;

  return tours.filter((tour) => {
    const userSeats = registrationsByTourId[tour.id] || 0;
    const metrics = getSeatMetrics(tour, userSeats);

    if (category !== 'all' && tour.category !== category) {
      return false;
    }

    if (type !== 'all' && tour.type !== type) {
      return false;
    }

    if (availability === 'available' && metrics.freeSeats <= 0) {
      return false;
    }

    if (availability === 'soldout' && metrics.freeSeats > 0) {
      return false;
    }

    if (availability === 'registered' && userSeats <= 0) {
      return false;
    }

    if (maxPrice !== null && !Number.isNaN(maxPrice) && Number(tour.price) > maxPrice) {
      return false;
    }

    if (search) {
      const haystack = [
        tour.title,
        tour.location,
        tour.guide,
        tour.category,
        tour.type,
        tour.shortDescription,
        tour.description,
      ]
        .join(' ')
        .toLowerCase();

      if (!haystack.includes(search)) {
        return false;
      }
    }

    return true;
  });
}

export function sortTours(
  tours: readonly Tour[] = [],
  sortBy: SortOption | string = 'date-asc',
  registrationsByTourId: Record<string, number> = {},
): Tour[] {
  const copy = [...tours];

  copy.sort((a, b) => {
    const seatsA = getSeatMetrics(a, registrationsByTourId[a.id] || 0).freeSeats;
    const seatsB = getSeatMetrics(b, registrationsByTourId[b.id] || 0).freeSeats;

    switch (sortBy) {
      case 'date-desc':
        return `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`);
      case 'price-asc':
        return Number(a.price) - Number(b.price);
      case 'price-desc':
        return Number(b.price) - Number(a.price);
      case 'seats-desc':
        return seatsB - seatsA;
      case 'seats-asc':
        return seatsA - seatsB;
      case 'rating-desc':
        return Number(b.rating) - Number(a.rating);
      case 'title-asc':
        return a.title.localeCompare(b.title);
      case 'date-asc':
      default:
        return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
    }
  });

  return copy;
}

export function paginateItems<T>(
  items: readonly T[] = [],
  requestedPage = 1,
  requestedPageSize = MAX_PAGE_SIZE,
): PaginationResult<T> {
  const safePageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(requestedPageSize) || MAX_PAGE_SIZE));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.min(totalPages, Math.max(1, Number(requestedPage) || 1));
  const startIndex = (currentPage - 1) * safePageSize;
  const pageItems = items.slice(startIndex, startIndex + safePageSize);
  const endIndex = startIndex + pageItems.length;

  return {
    items: pageItems,
    currentPage,
    pageSize: safePageSize,
    totalItems,
    totalPages,
    startIndex: totalItems > 0 ? startIndex + 1 : 0,
    endIndex,
  };
}

export function validateRegistrationInput(
  input: RegistrationInput = {},
  freeSeats = 0,
): ValidationResult {
  const errors: string[] = [];
  const fullName = String(input.fullName || '').trim();
  const email = String(input.email || '').trim();
  const phone = String(input.phone || '').trim();
  const seats = Number(input.seats);

  if (fullName.length < 2) {
    errors.push('Please enter your full name (at least 2 characters).');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Please enter a valid email address.');
  }

  if (phone.length < 7) {
    errors.push('Please enter a valid contact phone number.');
  }

  if (freeSeats <= 0) {
    errors.push('This tour is currently sold out with 0 free places remaining.');
  } else if (!Number.isInteger(seats) || seats < 1 || seats > freeSeats) {
    errors.push(`Please select between 1 and ${freeSeats} available seat(s).`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function groupToursByDate(tours: readonly Tour[] = []): TourDateGroup[] {
  const sorted = sortTours(tours, 'date-asc');
  const groups = new Map<string, Tour[]>();

  sorted.forEach((tour) => {
    const existing = groups.get(tour.date);
    if (existing) {
      existing.push(tour);
    } else {
      groups.set(tour.date, [tour]);
    }
  });

  return Array.from(groups.entries()).map(([date, dateTours]) => ({
    date,
    tours: dateTours,
  }));
}
