import {
  capitalize,
  escapeHtml,
  formatDate,
  formatPrice,
} from '../utils/dom.ts';
import {
  filterTours,
  getSeatMetrics,
  groupToursByDate,
} from '../utils/tours.ts';
import type { Store } from '../types/index.ts';

/**
 * Upcoming Excursions & Events Timetable Schedule View.
 */

export interface ScheduleViewOptions {
  store: Store;
  onOpenDetails?: (tourId: string) => void;
  onOpenRegister?: (tourId: string) => void;
}

export function renderScheduleView(
  container: HTMLElement,
  { store, onOpenDetails, onOpenRegister }: ScheduleViewOptions,
): void {
  const state = store.getState();
  const regMap = store.getRegistrationsByTourId();
  const { search, category } = state.scheduleFilter;

  const filtered = filterTours(state.tours, { search, category }, regMap);
  const grouped = groupToursByDate(filtered);

  const groupsHtml = grouped.length > 0
    ? grouped
      .map((group) => `
        <section class="schedule-group" aria-label="Schedule for ${escapeHtml(formatDate(group.date))}">
          <h3 class="schedule-group__date">
            <time datetime="${escapeHtml(group.date)}">${escapeHtml(formatDate(group.date))}</time>
          </h3>
          <div class="schedule-group__list">
            ${group.tours.map((tour) => {
              const metrics = getSeatMetrics(tour, regMap[tour.id] || 0);
              return `
                <article class="schedule-row">
                  <div class="schedule-row__time">
                    <span>${escapeHtml(tour.time)}</span>
                    <span class="schedule-row__duration">${escapeHtml(tour.duration)}</span>
                  </div>
                  <div class="schedule-row__info">
                    <h4 class="schedule-row__title">${escapeHtml(tour.title)}</h4>
                    <div class="schedule-row__meta">
                      <span>${escapeHtml(tour.location)}</span>
                      <span>&bull; Guide: ${escapeHtml(tour.guide)}</span>
                      <span>&bull; ${formatPrice(tour.price)}</span>
                      <span class="badge badge--category">${escapeHtml(capitalize(tour.category))}</span>
                      <span class="badge badge--${metrics.status}">
                        ${metrics.totalSeats} seats &middot; ${metrics.freeSeats} free
                      </span>
                      ${metrics.userSeats > 0
                        ? `<span class="badge badge--registered">Booked (${metrics.userSeats})</span>`
                        : ''}
                    </div>
                  </div>
                  <div class="schedule-row__actions">
                    <button
                      type="button"
                      class="btn btn--outline btn--sm"
                      data-action="details"
                      data-tour-id="${escapeHtml(tour.id)}"
                    >Itinerary</button>
                    <button
                      type="button"
                      class="btn btn--primary btn--sm"
                      data-action="register"
                      data-tour-id="${escapeHtml(tour.id)}"
                      ${metrics.freeSeats === 0 ? 'disabled' : ''}
                    >${metrics.freeSeats === 0 ? 'Sold Out' : 'Register'}</button>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </section>
      `)
      .join('')
    : `
      <div class="empty-state">
        <h3 class="empty-state__title">No scheduled excursions match your filter</h3>
        <p class="empty-state__text">Adjust the search term or category filter to view upcoming departures.</p>
      </div>
    `;

  container.innerHTML = `
    <div class="page-section">
      <div class="page-section__header">
        <div>
          <h2 class="page-section__title">Excursions &amp; Events Schedule</h2>
          <p class="page-section__subtitle">Chronological departure timetable with live seat capacity and instant registration.</p>
        </div>
        <a href="#calendar" class="btn btn--accent btn--sm">View My Registered Calendar</a>
      </div>

      <section class="gallery-toolbar" aria-label="Filter schedule">
        <div class="gallery-toolbar__filters">
          <label for="schedule-search" class="visually-hidden">Search schedule</label>
          <input
            type="search"
            id="schedule-search"
            class="gallery-toolbar__input"
            placeholder="Search schedule..."
            value="${escapeHtml(search)}"
          >
          <label for="schedule-category" class="visually-hidden">Filter schedule category</label>
          <select id="schedule-category" class="gallery-toolbar__select">
            <option value="all" ${category === 'all' ? 'selected' : ''}>All Categories</option>
            <option value="cultural" ${category === 'cultural' ? 'selected' : ''}>Cultural Heritage</option>
            <option value="nature" ${category === 'nature' ? 'selected' : ''}>Mountain &amp; Nature</option>
            <option value="gastronomy" ${category === 'gastronomy' ? 'selected' : ''}>Gastronomy</option>
            <option value="events" ${category === 'events' ? 'selected' : ''}>Festivals &amp; Events</option>
            <option value="adventure" ${category === 'adventure' ? 'selected' : ''}>Adventure</option>
          </select>
        </div>
        <span class="filter-panel__count">${filtered.length} scheduled departure(s)</span>
      </section>

      <div id="schedule-list-root">${groupsHtml}</div>
    </div>
  `;

  const searchEl = container.querySelector<HTMLInputElement>('#schedule-search');
  if (searchEl) {
    searchEl.addEventListener('input', (event: Event) => {
      const target = event.target as HTMLInputElement;
      const cursorPos = target.selectionStart ?? target.value.length;
      store.updateScheduleFilter({ search: target.value });
      const refreshed = container.querySelector<HTMLInputElement>('#schedule-search');
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(cursorPos, cursorPos);
      }
    });
  }

  const categoryEl = container.querySelector<HTMLSelectElement>('#schedule-category');
  if (categoryEl) {
    categoryEl.addEventListener('change', (event: Event) => {
      const target = event.target as HTMLSelectElement;
      store.updateScheduleFilter({ category: target.value });
    });
  }

  const listRoot = container.querySelector<HTMLElement>('#schedule-list-root');
  if (listRoot) {
    listRoot.addEventListener('click', (event: MouseEvent) => {
      const target = event.target;
      const btn = target instanceof Element ? target.closest<HTMLButtonElement>('button[data-action]') : null;
      if (!btn) {
        return;
      }
      const action = btn.getAttribute('data-action');
      const tourId = btn.getAttribute('data-tour-id');
      if (!tourId) {
        return;
      }
      if (action === 'details' && typeof onOpenDetails === 'function') {
        onOpenDetails(tourId);
      } else if (action === 'register' && typeof onOpenRegister === 'function') {
        onOpenRegister(tourId);
      }
    });
  }
}
