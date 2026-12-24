import { escapeHtml } from '../utils/dom.ts';
import { buildBreadcrumbs } from '../services/router.ts';
import type { Registration, RouteName, Tour } from '../types/index.ts';

/**
 * Navigation, responsive drawer, submenu toggle, breadcrumbs, and sidebar booking sync.
 */

export function renderBreadcrumbs(
  listEl: HTMLElement | null,
  statusEl: HTMLElement | null,
  route: RouteName,
  params: Record<string, string> = {},
  statusText = '',
): void {
  if (listEl) {
    const items = buildBreadcrumbs(route, params);
    listEl.innerHTML = items
      .map((crumb) => {
        if (crumb.current) {
          return `<li class="breadcrumbs__item"><span class="breadcrumbs__current" aria-current="page">${escapeHtml(crumb.label)}</span></li>`;
        }
        return `<li class="breadcrumbs__item"><a href="${escapeHtml(crumb.hash)}" class="breadcrumbs__link">${escapeHtml(crumb.label)}</a></li>`;
      })
      .join('');
  }

  if (statusEl) {
    statusEl.textContent = statusText;
  }
}

export function updateActiveNavigation(route: RouteName): void {
  const navRoute: RouteName = route === 'schedule' ? 'tours' : route;

  document.querySelectorAll<HTMLAnchorElement>('.main-nav__link[data-route]').forEach((link) => {
    const isActive = link.getAttribute('data-route') === navRoute;
    link.classList.toggle('main-nav__link--active', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });

  document.querySelectorAll<HTMLAnchorElement>('.side-menu__link[data-side-route]').forEach((link) => {
    const isActive = link.getAttribute('data-side-route') === route;
    link.classList.toggle('side-menu__link--active', isActive);
  });
}

export function updateBookingIndicators(
  registrations: readonly Pick<Registration, 'tourId' | 'seats'>[] = [],
  toursById: Record<string, Pick<Tour, 'title' | 'date' | 'time'>> = {},
): void {
  const badgeEl = document.getElementById('nav-booking-count');
  const summaryEl = document.getElementById('sidebar-summary-text');

  const totalBookings = registrations.length;
  const totalSeats = registrations.reduce((sum, item) => sum + (Number(item.seats) || 0), 0);

  if (badgeEl) {
    badgeEl.textContent = String(totalBookings);
  }

  if (summaryEl) {
    if (totalBookings === 0) {
      summaryEl.textContent = 'No tours registered yet. Browse excursions to reserve your spots.';
    } else {
      const nextTour = registrations
        .map((booking) => toursById[booking.tourId])
        .filter((tour): tour is Pick<Tour, 'title' | 'date' | 'time'> => Boolean(tour))
        .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))[0];

      const nextLine = nextTour ? ` Next: ${nextTour.title} (${nextTour.date}).` : '';
      summaryEl.textContent = `${totalBookings} active booking(s) (${totalSeats} seat(s)).${nextLine}`;
    }
  }
}

export interface NavigationControlOptions {
  onGlobalSearch?: (query: string) => void;
}

export function bindNavigationControls({ onGlobalSearch }: NavigationControlOptions = {}): void {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const mainNav = document.getElementById('main-nav');
  const submenuTrigger = document.getElementById('submenu-trigger');
  const submenuParent = submenuTrigger ? submenuTrigger.closest('.main-nav__item--has-submenu') : null;
  const searchForm = document.getElementById('global-search-form');
  const searchInput = document.getElementById('global-search-input') as HTMLInputElement | null;

  if (toggleBtn && mainNav) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('main-nav--open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  if (submenuTrigger && submenuParent) {
    submenuTrigger.addEventListener('click', (event: MouseEvent) => {
      const isMobileViewport = window.innerWidth <= 768;
      if (isMobileViewport) {
        event.preventDefault();
        const open = submenuParent.classList.toggle('main-nav__item--open');
        submenuTrigger.setAttribute('aria-expanded', String(open));
      }
    });
  }

  if (mainNav) {
    mainNav.addEventListener('click', (event: MouseEvent) => {
      const target = event.target;
      const link = target instanceof Element ? target.closest('a') : null;
      if (!link) {
        return;
      }
      if (link === submenuTrigger && window.innerWidth <= 768) {
        return;
      }
      mainNav.classList.remove('main-nav--open');
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
      if (submenuParent) {
        submenuParent.classList.remove('main-nav__item--open');
      }
    });
  }

  if (searchForm && searchInput && typeof onGlobalSearch === 'function') {
    searchForm.addEventListener('submit', (event: Event) => {
      event.preventDefault();
      onGlobalSearch(searchInput.value.trim());
    });
  }
}
