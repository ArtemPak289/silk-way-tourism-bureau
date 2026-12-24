import {
  capitalize,
  escapeHtml,
  formatDate,
  formatPrice,
  showToast,
} from '../utils/dom.ts';
import { getSeatMetrics } from '../utils/tours.ts';
import type { ErrorHandler } from '../services/errorHandler.ts';
import type {
  ModalController,
  SeatStatus,
  Store,
  Tour,
} from '../types/index.ts';

/**
 * Reusable Tour Card renderer and modal builders for Tour Details/Schedule & Registration.
 */

export function renderTourCardHtml(tour: Tour, userBookedSeats = 0): string {
  const metrics = getSeatMetrics(tour, userBookedSeats);
  const statusLabels: Record<SeatStatus, string> = {
    available: `${metrics.freeSeats} free`,
    limited: `Only ${metrics.freeSeats} left`,
    soldout: 'Sold out',
  };

  const freeClass = metrics.freeSeats === 0
    ? 'tour-card__seats-free--none'
    : (metrics.freeSeats <= 3 ? 'tour-card__seats-free--low' : '');

  const barClass = metrics.freeSeats === 0
    ? 'tour-card__bar-fill--full'
    : (metrics.freeSeats <= 3 ? 'tour-card__bar-fill--low' : '');

  const registerBtnLabel = metrics.freeSeats === 0
    ? 'Sold Out'
    : (metrics.userSeats > 0 ? 'Add More Seats' : 'Register');

  return `
    <article class="tour-card" data-tour-id="${escapeHtml(tour.id)}">
      <div class="tour-card__media">
        <img
          src="${escapeHtml(tour.image)}"
          alt="${escapeHtml(tour.title)}"
          class="tour-card__img"
          loading="lazy"
        >
        <div class="tour-card__badges">
          <span class="badge badge--category">${escapeHtml(capitalize(tour.category))} &middot; ${escapeHtml(capitalize(tour.type))}</span>
          <span class="badge badge--${metrics.status}">${escapeHtml(statusLabels[metrics.status])}</span>
        </div>
        <span class="tour-card__price">${formatPrice(tour.price)}</span>
      </div>

      <div class="tour-card__body">
        <div class="tour-card__meta">
          <time datetime="${escapeHtml(tour.date)}">${escapeHtml(formatDate(tour.date))} &middot; ${escapeHtml(tour.time)}</time>
          <span>&bull; ${escapeHtml(tour.location)}</span>
          <span>&bull; &#9733; ${escapeHtml(tour.rating)}</span>
        </div>
        <h3 class="tour-card__title">${escapeHtml(tour.title)}</h3>
        <p class="tour-card__desc">${escapeHtml(tour.shortDescription)}</p>

        <div class="tour-card__seats">
          <div class="tour-card__seats-text">
            <span>Seats: <strong>${metrics.totalSeats}</strong> total (${metrics.bookedSeats} booked)</span>
            <span class="tour-card__seats-free ${freeClass}">
              ${metrics.freeSeats} free place${metrics.freeSeats === 1 ? '' : 's'}
            </span>
          </div>
          <div class="tour-card__bar" aria-label="Seat occupancy ${metrics.occupancyPercent}%">
            <div class="tour-card__bar-fill ${barClass}" style="width: ${metrics.occupancyPercent}%"></div>
          </div>
          ${metrics.userSeats > 0
            ? `<span class="badge badge--registered">You reserved ${metrics.userSeats} seat(s)</span>`
            : ''}
        </div>

        <div class="tour-card__actions">
          <button
            type="button"
            class="btn btn--outline btn--sm"
            data-action="details"
            data-tour-id="${escapeHtml(tour.id)}"
          >Details &amp; Schedule</button>
          <button
            type="button"
            class="btn btn--primary btn--sm"
            data-action="register"
            data-tour-id="${escapeHtml(tour.id)}"
            ${metrics.freeSeats === 0 ? 'disabled' : ''}
          >${escapeHtml(registerBtnLabel)}</button>
        </div>
      </div>
    </article>
  `;
}

export interface TourDetailModalOptions {
  tourId: string;
  store: Store;
  modal: ModalController;
  onOpenRegister?: (tourId: string) => void;
}

export function openTourDetailModal({
  tourId,
  store,
  modal,
  onOpenRegister,
}: TourDetailModalOptions): void {
  const tour = store.getTourById(tourId);
  if (!tour) {
    return;
  }

  const metrics = store.getTourMetrics(tourId);
  if (!metrics) {
    return;
  }

  const userBookings = store.getBookingsForTour(tourId);
  const scheduleItems = (tour.schedule || [])
    .map((step) => `
      <li class="tour-detail__schedule-item">
        <strong>${escapeHtml(step.time)}</strong>
        <span>${escapeHtml(step.activity)}</span>
      </li>
    `)
    .join('');

  const highlightsHtml = (tour.highlights || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  const bookingsMarkup = userBookings.length > 0
    ? `
      <section>
        <h3>Your Registration(s) for This Tour</h3>
        <div class="bookings-sidebar__list">
          ${userBookings.map((booking) => `
            <div class="booking-item">
              <div class="booking-item__header">
                <strong class="booking-item__title">${escapeHtml(booking.fullName)} (${booking.seats} seat${booking.seats === 1 ? '' : 's'})</strong>
                <span class="badge badge--registered">${escapeHtml(booking.bookingId)}</span>
              </div>
              <p class="booking-item__meta">${escapeHtml(booking.email)} &middot; ${escapeHtml(booking.phone)}</p>
              <div class="booking-item__actions">
                <button
                  type="button"
                  class="btn btn--danger btn--sm"
                  data-cancel-booking="${escapeHtml(booking.bookingId)}"
                >Cancel Registration</button>
              </div>
            </div>
          `).join('')}
        </div>
      </section>
    `
    : '';

  modal.open({
    title: tour.title,
    contentHtml: `
      <div class="tour-detail">
        <img src="${escapeHtml(tour.image)}" alt="${escapeHtml(tour.title)}" class="tour-detail__img">
        <p>${escapeHtml(tour.description)}</p>

        <div class="tour-detail__meta-grid">
          <div class="tour-detail__meta-box">
            <span class="tour-detail__meta-label">Date &amp; Start</span>
            <strong>${escapeHtml(formatDate(tour.date))} &middot; ${escapeHtml(tour.time)}</strong>
          </div>
          <div class="tour-detail__meta-box">
            <span class="tour-detail__meta-label">Location &amp; Duration</span>
            <strong>${escapeHtml(tour.location)} (${escapeHtml(tour.duration)})</strong>
          </div>
          <div class="tour-detail__meta-box">
            <span class="tour-detail__meta-label">Total / Free Seats</span>
            <strong>${metrics.totalSeats} seats &middot; ${metrics.freeSeats} free</strong>
          </div>
          <div class="tour-detail__meta-box">
            <span class="tour-detail__meta-label">Lead Guide</span>
            <strong>${escapeHtml(tour.guide)}</strong>
          </div>
          <div class="tour-detail__meta-box">
            <span class="tour-detail__meta-label">Price per Guest</span>
            <strong>${formatPrice(tour.price)}</strong>
          </div>
          <div class="tour-detail__meta-box">
            <span class="tour-detail__meta-label">Meeting Point</span>
            <strong>${escapeHtml(tour.meetingPoint)}</strong>
          </div>
        </div>

        <section>
          <h3>Tour Schedule</h3>
          <ol class="tour-detail__schedule-list">${scheduleItems}</ol>
        </section>

        <section>
          <h3>Included Highlights</h3>
          <ul class="tour-detail__highlights">${highlightsHtml}</ul>
        </section>

        ${bookingsMarkup}

        <div class="form-stack__actions">
          <button type="button" class="btn btn--outline" data-modal-close="true">Close</button>
          <button
            type="button"
            class="btn btn--primary"
            data-switch-to-register="${escapeHtml(tour.id)}"
            ${metrics.freeSeats === 0 ? 'disabled' : ''}
          >${metrics.freeSeats === 0 ? 'Sold Out' : 'Register for This Tour'}</button>
        </div>
      </div>
    `,
    onMount(bodyEl: HTMLElement) {
      const registerBtn = bodyEl.querySelector<HTMLButtonElement>('[data-switch-to-register]');
      if (registerBtn && typeof onOpenRegister === 'function') {
        registerBtn.addEventListener('click', () => {
          onOpenRegister(tour.id);
        });
      }

      bodyEl.querySelectorAll<HTMLButtonElement>('[data-cancel-booking]').forEach((cancelBtn) => {
        cancelBtn.addEventListener('click', () => {
          const bookingId = cancelBtn.getAttribute('data-cancel-booking');
          if (!bookingId) {
            return;
          }
          store.cancelRegistration(bookingId);
          showToast('Registration cancelled and seats returned to available pool.', 'info');
          openTourDetailModal({ tourId, store, modal, onOpenRegister });
        });
      });
    },
  });
}

export interface RegistrationModalOptions {
  tourId: string;
  store: Store;
  modal: ModalController;
  errorHandler?: ErrorHandler;
}

export function openRegistrationModal({
  tourId,
  store,
  modal,
  errorHandler,
}: RegistrationModalOptions): void {
  const tour = store.getTourById(tourId);
  if (!tour) {
    return;
  }

  const metrics = store.getTourMetrics(tourId);
  if (!metrics || metrics.freeSeats <= 0) {
    showToast('Sorry, this excursion is currently sold out.', 'error');
    return;
  }

  const maxSelectable = metrics.freeSeats;
  const seatOptions = Array.from({ length: maxSelectable }, (_, index) => {
    const count = index + 1;
    return `<option value="${count}">${count} seat${count === 1 ? '' : 's'} (${formatPrice(count * tour.price)})</option>`;
  }).join('');

  modal.open({
    title: `Register: ${tour.title}`,
    contentHtml: `
      <form class="form-stack" id="tour-registration-form" novalidate>
        <div class="tour-detail__meta-grid">
          <div class="tour-detail__meta-box">
            <span class="tour-detail__meta-label">Date &amp; Time</span>
            <strong>${escapeHtml(formatDate(tour.date))} &middot; ${escapeHtml(tour.time)}</strong>
          </div>
          <div class="tour-detail__meta-box">
            <span class="tour-detail__meta-label">Total Seats</span>
            <strong>${metrics.totalSeats} seats</strong>
          </div>
          <div class="tour-detail__meta-box">
            <span class="tour-detail__meta-label">Free Places Available</span>
            <strong>${metrics.freeSeats} free</strong>
          </div>
        </div>

        <div class="form-stack__row">
          <div class="form-stack__field">
            <label for="reg-fullname" class="form-stack__label">Full Name *</label>
            <input
              type="text"
              id="reg-fullname"
              name="fullName"
              class="form-stack__input"
              placeholder="e.g. Azizbek Karimov"
              required
            >
          </div>
          <div class="form-stack__field">
            <label for="reg-seats" class="form-stack__label">Number of Seats *</label>
            <select id="reg-seats" name="seats" class="form-stack__select">
              ${seatOptions}
            </select>
          </div>
        </div>

        <div class="form-stack__row">
          <div class="form-stack__field">
            <label for="reg-email" class="form-stack__label">Email Address *</label>
            <input
              type="email"
              id="reg-email"
              name="email"
              class="form-stack__input"
              placeholder="you@example.com"
              required
            >
          </div>
          <div class="form-stack__field">
            <label for="reg-phone" class="form-stack__label">Phone Number *</label>
            <input
              type="tel"
              id="reg-phone"
              name="phone"
              class="form-stack__input"
              placeholder="+998 90 123 45 67"
              required
            >
          </div>
        </div>

        <div class="form-stack__field">
          <label for="reg-notes" class="form-stack__label">Special Requests (Optional)</label>
          <textarea
            id="reg-notes"
            name="notes"
            class="form-stack__textarea"
            placeholder="Dietary preferences, language needs, or accessibility notes..."
          ></textarea>
        </div>

        <p class="form-stack__error" id="reg-form-error" aria-live="polite"></p>

        <div class="form-stack__actions">
          <button type="button" class="btn btn--outline" data-modal-close="true">Cancel</button>
          <button type="submit" class="btn btn--primary">Confirm Registration</button>
        </div>
      </form>
    `,
    onMount(bodyEl: HTMLElement) {
      const form = bodyEl.querySelector<HTMLFormElement>('#tour-registration-form');
      const errorEl = bodyEl.querySelector<HTMLElement>('#reg-form-error');
      if (!form) {
        return;
      }

      form.addEventListener('submit', (event: Event) => {
        event.preventDefault();
        const formData = new FormData(form);
        const payload = {
          fullName: String(formData.get('fullName') ?? ''),
          email: String(formData.get('email') ?? ''),
          phone: String(formData.get('phone') ?? ''),
          seats: Number(formData.get('seats')),
          notes: String(formData.get('notes') ?? ''),
        };

        try {
          const booking = store.registerForTour(tourId, payload);
          modal.close();
          showToast(
            `Confirmed! ${booking.seats} seat(s) reserved for "${tour.title}". Added to My Calendar.`,
            'success',
          );
        } catch (err) {
          if (errorEl) {
            errorEl.textContent = err instanceof Error ? err.message : 'Registration failed.';
          }
          if (errorHandler && (!(err instanceof Error) || err.name !== 'ValidationError')) {
            errorHandler.handle(err, { context: 'Tour Registration' });
          }
        }
      });
    },
  });
}
