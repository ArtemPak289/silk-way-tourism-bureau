import {
  escapeHtml,
  formatDate,
  formatPrice,
  showToast,
} from '../utils/dom.ts';
import {
  MONTH_NAMES,
  WEEKDAY_LABELS,
  buildMonthGrid,
  mapBookingsByDate,
  shiftMonth,
} from '../utils/calendar.ts';
import type { EnrichedBooking, Store } from '../types/index.ts';

/**
 * My Calendar View — displays an interactive monthly calendar of tours
 * for which the user is registered, plus booking management controls.
 */

export interface CalendarViewOptions {
  store: Store;
  onOpenDetails?: (tourId: string) => void;
}

export function renderCalendarView(
  container: HTMLElement,
  { store, onOpenDetails }: CalendarViewOptions,
): void {
  const state = store.getState();
  const { calendarState, registrations, toursById } = state;
  const { year, month, selectedDate } = calendarState;

  const bookingsByDate = mapBookingsByDate(registrations, toursById);
  const cells = buildMonthGrid(year, month);

  const selectedDayBookings = selectedDate ? (bookingsByDate[selectedDate] || []) : [];

  const allEnrichedBookings: EnrichedBooking[] = registrations
    .map((booking) => {
      const tour = toursById[booking.tourId];
      return tour ? { ...booking, tour } : null;
    })
    .filter((item): item is EnrichedBooking => item !== null)
    .sort((a, b) => `${a.tour.date} ${a.tour.time}`.localeCompare(`${b.tour.date} ${b.tour.time}`));

  const weekdaysHtml = WEEKDAY_LABELS
    .map((label) => `<div class="calendar-panel__weekday">${label}</div>`)
    .join('');

  const gridHtml = cells
    .map((cell) => {
      const dayEvents = bookingsByDate[cell.isoDate] || [];
      const classes = ['calendar-day'];
      if (!cell.inCurrentMonth) {
        classes.push('calendar-day--muted');
      }
      if (cell.isToday) {
        classes.push('calendar-day--today');
      }
      if (dayEvents.length > 0) {
        classes.push('calendar-day--has-events');
      }
      if (cell.isoDate === selectedDate) {
        classes.push('calendar-day--selected');
      }

      const eventsMarkup = dayEvents
        .map((booking) => `
          <span class="calendar-day__event" title="${escapeHtml(`${booking.tour.time} ${booking.tour.title} (${booking.seats} seat(s))`)}">
            ${escapeHtml(booking.tour.time)} ${escapeHtml(booking.tour.title)}
          </span>
        `)
        .join('');

      return `
        <button
          type="button"
          class="${classes.join(' ')}"
          data-calendar-date="${cell.isoDate}"
          aria-label="${escapeHtml(formatDate(cell.isoDate))}, ${dayEvents.length} registered tour(s)"
        >
          <span class="calendar-day__num">${cell.day}</span>
          ${eventsMarkup}
        </button>
      `;
    })
    .join('');

  const renderBookingCard = (booking: EnrichedBooking): string => `
    <article class="booking-item">
      <div class="booking-item__header">
        <h4 class="booking-item__title">${escapeHtml(booking.tour.title)}</h4>
        <span class="badge badge--registered">${booking.seats} seat${booking.seats === 1 ? '' : 's'}</span>
      </div>
      <p class="booking-item__meta">
        <time datetime="${escapeHtml(booking.tour.date)}">${escapeHtml(formatDate(booking.tour.date))} &middot; ${escapeHtml(booking.tour.time)}</time>
        &bull; ${escapeHtml(booking.tour.location)}
      </p>
      <p class="booking-item__meta">
        Guest: <strong>${escapeHtml(booking.fullName)}</strong> &middot;
        Ref: ${escapeHtml(booking.bookingId)} &middot;
        Total: ${formatPrice(booking.seats * booking.tour.price)}
      </p>
      <div class="booking-item__actions">
        <button
          type="button"
          class="btn btn--outline btn--sm"
          data-cal-action="details"
          data-tour-id="${escapeHtml(booking.tourId)}"
        >Tour &amp; Schedule</button>
        <button
          type="button"
          class="btn btn--danger btn--sm"
          data-cal-action="cancel"
          data-booking-id="${escapeHtml(booking.bookingId)}"
        >Cancel</button>
      </div>
    </article>
  `;

  const selectedDaySection = selectedDate
    ? `
      <div class="bookings-sidebar">
        <h3 class="bookings-sidebar__title">Selected Date: ${escapeHtml(formatDate(selectedDate))}</h3>
        ${selectedDayBookings.length > 0
          ? `<div class="bookings-sidebar__list">${selectedDayBookings.map(renderBookingCard).join('')}</div>`
          : '<p class="booking-item__meta">No registered tours on this date. Select a highlighted date or browse excursions to book.</p>'}
      </div>
    `
    : '';

  const allBookingsSection = `
    <div class="bookings-sidebar">
      <h3 class="bookings-sidebar__title">All Registered Tours (${allEnrichedBookings.length})</h3>
      ${allEnrichedBookings.length > 0
        ? `<div class="bookings-sidebar__list">${allEnrichedBookings.map(renderBookingCard).join('')}</div>`
        : `
          <p class="booking-item__meta">You have not registered for any tours yet.</p>
          <a href="#tours" class="btn btn--primary btn--sm">Explore Excursions &amp; Register</a>
        `}
    </div>
  `;

  container.innerHTML = `
    <div class="page-section">
      <div class="page-section__header">
        <div>
          <h2 class="page-section__title">My Registered Tours Calendar</h2>
          <p class="page-section__subtitle">Track every excursion and event you have booked. Click any date to inspect or cancel registrations.</p>
        </div>
        <a href="#tours" class="btn btn--primary btn--sm">+ Register for Another Tour</a>
      </div>

      <div class="calendar-layout">
        <section class="calendar-panel" aria-label="Monthly tour registration calendar">
          <div class="calendar-panel__toolbar">
            <h3 class="calendar-panel__month">${MONTH_NAMES[month]} ${year}</h3>
            <div class="calendar-panel__nav">
              <button type="button" class="btn btn--outline btn--sm" id="cal-prev-month">&larr; Prev</button>
              <button type="button" class="btn btn--outline btn--sm" id="cal-today-btn">Today</button>
              <button type="button" class="btn btn--outline btn--sm" id="cal-next-month">Next &rarr;</button>
            </div>
          </div>

          <div class="calendar-panel__weekdays">${weekdaysHtml}</div>
          <div class="calendar-panel__grid" id="calendar-grid">${gridHtml}</div>
        </section>

        <div class="page-section" style="gap: 16px; margin: 0;" id="calendar-bookings-panel">
          ${selectedDaySection}
          ${allBookingsSection}
        </div>
      </div>
    </div>
  `;

  const prevBtn = container.querySelector<HTMLButtonElement>('#cal-prev-month');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      const next = shiftMonth(year, month, -1);
      store.updateCalendarState({ year: next.year, month: next.month });
    });
  }

  const nextBtn = container.querySelector<HTMLButtonElement>('#cal-next-month');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      const next = shiftMonth(year, month, 1);
      store.updateCalendarState({ year: next.year, month: next.month });
    });
  }

  const todayBtn = container.querySelector<HTMLButtonElement>('#cal-today-btn');
  if (todayBtn) {
    todayBtn.addEventListener('click', () => {
      const now = new Date();
      store.updateCalendarState({
        year: now.getFullYear(),
        month: now.getMonth(),
      });
    });
  }

  const gridEl = container.querySelector<HTMLElement>('#calendar-grid');
  if (gridEl) {
    gridEl.addEventListener('click', (event: MouseEvent) => {
      const target = event.target;
      const dayBtn = target instanceof Element ? target.closest<HTMLButtonElement>('[data-calendar-date]') : null;
      if (!dayBtn) {
        return;
      }
      const clickedDate = dayBtn.getAttribute('data-calendar-date');
      store.updateCalendarState({ selectedDate: clickedDate });
    });
  }

  const bookingsPanel = container.querySelector<HTMLElement>('#calendar-bookings-panel');
  if (bookingsPanel) {
    bookingsPanel.addEventListener('click', (event: MouseEvent) => {
      const target = event.target;
      const actionBtn = target instanceof Element ? target.closest<HTMLButtonElement>('[data-cal-action]') : null;
      if (!actionBtn) {
        return;
      }
      const action = actionBtn.getAttribute('data-cal-action');
      if (action === 'details' && typeof onOpenDetails === 'function') {
        const tourId = actionBtn.getAttribute('data-tour-id');
        if (tourId) {
          onOpenDetails(tourId);
        }
      } else if (action === 'cancel') {
        const bookingId = actionBtn.getAttribute('data-booking-id');
        if (!bookingId) {
          return;
        }
        const removed = store.cancelRegistration(bookingId);
        if (removed) {
          showToast('Booking cancelled and seats restored to the tour.', 'info');
        }
      }
    });
  }
}
