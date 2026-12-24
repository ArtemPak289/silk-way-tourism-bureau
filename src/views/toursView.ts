import { escapeHtml } from '../utils/dom.ts';
import {
  filterTours,
  paginateItems,
  sortTours,
} from '../utils/tours.ts';
import {
  bindPaginationEvents,
  renderPaginationHtml,
} from '../components/pagination.ts';
import { renderTourCardHtml } from '../components/tourModals.ts';
import type { ResolvedTourFilters, SortOption, Store } from '../types/index.ts';

/**
 * Excursions & Events Data Page — Search, Multi-filter, Sort, Seat Tracking,
 * Interactive Registration, and Client Pagination (max 10 elements per page).
 */

export interface ToursViewOptions {
  store: Store;
  onOpenDetails?: (tourId: string) => void;
  onOpenRegister?: (tourId: string) => void;
}

export function renderToursView(
  container: HTMLElement,
  { store, onOpenDetails, onOpenRegister }: ToursViewOptions,
): void {
  const state = store.getState();
  const { filters, tours } = state;
  const regMap = store.getRegistrationsByTourId();

  const filtered = filterTours(tours, filters, regMap);
  const sorted = sortTours(filtered, filters.sortBy, regMap);
  const pagination = paginateItems(sorted, filters.page, filters.pageSize);

  const cardsHtml = pagination.items.length > 0
    ? pagination.items.map((tour) => renderTourCardHtml(tour, regMap[tour.id] || 0)).join('')
    : `
      <div class="empty-state">
        <h3 class="empty-state__title">No matching excursions or events</h3>
        <p class="empty-state__text">Try clearing one or more filters or adjusting your search query.</p>
        <button type="button" class="btn btn--primary" id="empty-reset-filters">Reset All Filters</button>
      </div>
    `;

  container.innerHTML = `
    <div class="page-section">
      <div class="page-section__header">
        <div>
          <h2 class="page-section__title">Excursions &amp; Cultural Events</h2>
          <p class="page-section__subtitle">Compare schedules, check live seat availability, and register interactively.</p>
        </div>
        <a href="#schedule" class="btn btn--outline btn--sm">Switch to Timetable Schedule</a>
      </div>

      <section class="filter-panel" aria-label="Search, filter, and sort excursions">
        <div class="filter-panel__row">
          <div class="filter-panel__field">
            <label for="tours-search" class="filter-panel__label">Search</label>
            <input
              type="search"
              id="tours-search"
              class="filter-panel__input"
              placeholder="Title, city, guide..."
              value="${escapeHtml(filters.search)}"
            >
          </div>

          <div class="filter-panel__field">
            <label for="tours-category" class="filter-panel__label">Category</label>
            <select id="tours-category" class="filter-panel__select">
              <option value="all" ${filters.category === 'all' ? 'selected' : ''}>All Categories</option>
              <option value="cultural" ${filters.category === 'cultural' ? 'selected' : ''}>Cultural Heritage</option>
              <option value="nature" ${filters.category === 'nature' ? 'selected' : ''}>Mountain &amp; Nature</option>
              <option value="gastronomy" ${filters.category === 'gastronomy' ? 'selected' : ''}>Gastronomy &amp; Bazaars</option>
              <option value="events" ${filters.category === 'events' ? 'selected' : ''}>Festivals &amp; Workshops</option>
              <option value="adventure" ${filters.category === 'adventure' ? 'selected' : ''}>Desert &amp; Adventure</option>
            </select>
          </div>

          <div class="filter-panel__field">
            <label for="tours-type" class="filter-panel__label">Format</label>
            <select id="tours-type" class="filter-panel__select">
              <option value="all" ${filters.type === 'all' ? 'selected' : ''}>Excursions &amp; Events</option>
              <option value="excursion" ${filters.type === 'excursion' ? 'selected' : ''}>Excursions Only</option>
              <option value="event" ${filters.type === 'event' ? 'selected' : ''}>Special Events Only</option>
            </select>
          </div>

          <div class="filter-panel__field">
            <label for="tours-availability" class="filter-panel__label">Seat Status</label>
            <select id="tours-availability" class="filter-panel__select">
              <option value="all" ${filters.availability === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="available" ${filters.availability === 'available' ? 'selected' : ''}>Free Places Available</option>
              <option value="registered" ${filters.availability === 'registered' ? 'selected' : ''}>Registered by Me</option>
              <option value="soldout" ${filters.availability === 'soldout' ? 'selected' : ''}>Sold Out</option>
            </select>
          </div>

          <div class="filter-panel__field">
            <label for="tours-price" class="filter-panel__label">Max Price</label>
            <select id="tours-price" class="filter-panel__select">
              <option value="all" ${filters.maxPrice === 'all' ? 'selected' : ''}>Any Price</option>
              <option value="50" ${String(filters.maxPrice) === '50' ? 'selected' : ''}>Up to $50</option>
              <option value="80" ${String(filters.maxPrice) === '80' ? 'selected' : ''}>Up to $80</option>
              <option value="120" ${String(filters.maxPrice) === '120' ? 'selected' : ''}>Up to $120</option>
            </select>
          </div>
        </div>

        <div class="filter-panel__row--secondary">
          <span class="filter-panel__count">
            Found <strong>${filtered.length}</strong> of ${tours.length} tours
          </span>

          <div class="filter-panel__controls">
            <label for="tours-sort" class="filter-panel__label">Sort by</label>
            <select id="tours-sort" class="filter-panel__select" style="width: auto;">
              <option value="date-asc" ${filters.sortBy === 'date-asc' ? 'selected' : ''}>Date: Soonest First</option>
              <option value="date-desc" ${filters.sortBy === 'date-desc' ? 'selected' : ''}>Date: Latest First</option>
              <option value="price-asc" ${filters.sortBy === 'price-asc' ? 'selected' : ''}>Price: Low to High</option>
              <option value="price-desc" ${filters.sortBy === 'price-desc' ? 'selected' : ''}>Price: High to Low</option>
              <option value="seats-desc" ${filters.sortBy === 'seats-desc' ? 'selected' : ''}>Most Free Places</option>
              <option value="seats-asc" ${filters.sortBy === 'seats-asc' ? 'selected' : ''}>Fewest Free Places</option>
              <option value="rating-desc" ${filters.sortBy === 'rating-desc' ? 'selected' : ''}>Highest Rated</option>
              <option value="title-asc" ${filters.sortBy === 'title-asc' ? 'selected' : ''}>Title: A&ndash;Z</option>
            </select>

            <label for="tours-page-size" class="filter-panel__label">Per page</label>
            <select id="tours-page-size" class="filter-panel__select" style="width: auto;">
              <option value="6" ${filters.pageSize === 6 ? 'selected' : ''}>6 / page</option>
              <option value="8" ${filters.pageSize === 8 ? 'selected' : ''}>8 / page</option>
              <option value="10" ${filters.pageSize === 10 ? 'selected' : ''}>10 / page (max)</option>
            </select>

            <button type="button" class="btn btn--outline btn--sm" id="reset-filters-btn">Reset</button>
          </div>
        </div>
      </section>

      <section class="tours-grid" id="tours-catalog-grid" aria-label="Excursions catalog">
        ${cardsHtml}
      </section>

      <div id="tours-pagination-wrap">
        ${renderPaginationHtml(pagination, 'excursions')}
      </div>
    </div>
  `;

  const searchInput = container.querySelector<HTMLInputElement>('#tours-search');
  if (searchInput) {
    searchInput.addEventListener('input', (event: Event) => {
      const target = event.target as HTMLInputElement;
      const cursorPos = target.selectionStart ?? target.value.length;
      store.updateFilters({ search: target.value });
      const refreshed = container.querySelector<HTMLInputElement>('#tours-search');
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(cursorPos, cursorPos);
      }
    });
  }

  const bindSelect = <K extends keyof ResolvedTourFilters>(
    selector: string,
    field: K,
    transform: (val: string) => ResolvedTourFilters[K],
  ): void => {
    const el = container.querySelector<HTMLSelectElement>(selector);
    if (el) {
      el.addEventListener('change', (event: Event) => {
        const target = event.target as HTMLSelectElement;
        store.updateFilters({ [field]: transform(target.value) });
      });
    }
  };

  bindSelect('#tours-category', 'category', (val) => val);
  bindSelect('#tours-type', 'type', (val) => val);
  bindSelect('#tours-availability', 'availability', (val) => val);
  bindSelect('#tours-price', 'maxPrice', (val) => val);
  bindSelect('#tours-sort', 'sortBy', (val) => val as SortOption);
  bindSelect('#tours-page-size', 'pageSize', Number);

  const resetBtn = container.querySelector<HTMLButtonElement>('#reset-filters-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => store.resetFilters());
  }

  const emptyResetBtn = container.querySelector<HTMLButtonElement>('#empty-reset-filters');
  if (emptyResetBtn) {
    emptyResetBtn.addEventListener('click', () => store.resetFilters());
  }

  const catalogGrid = container.querySelector<HTMLElement>('#tours-catalog-grid');
  if (catalogGrid) {
    catalogGrid.addEventListener('click', (event: MouseEvent) => {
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

  const paginationWrap = container.querySelector<HTMLElement>('#tours-pagination-wrap');
  bindPaginationEvents(paginationWrap, (page) => {
    store.updateFilters({ page });
    container.scrollTop = 0;
  });
}
