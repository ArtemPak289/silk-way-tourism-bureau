import { describe, expect, test, vi } from 'vitest';
import { HeroSlider } from '../src/components/slider.ts';
import { AppModal } from '../src/components/modal.ts';
import { bindPaginationEvents, renderPaginationHtml } from '../src/components/pagination.ts';
import {
  bindNavigationControls,
  renderBreadcrumbs,
  updateActiveNavigation,
  updateBookingIndicators,
} from '../src/components/navigation.ts';
import {
  openRegistrationModal,
  openTourDetailModal,
  renderTourCardHtml,
} from '../src/components/tourModals.ts';
import { createStore } from '../src/services/store.ts';
import type { Tour } from '../src/types/index.ts';

describe('UI components', () => {
  test('HeroSlider mounts, advances, wraps, handles dot clicks, and pauses on hover', () => {
    vi.useFakeTimers();
    document.body.innerHTML = `
      <section id="hero-slider">
        <div id="slider-track"></div>
        <button id="slider-prev"></button>
        <button id="slider-next"></button>
        <div id="slider-dots"></div>
      </section>
    `;

    const slider = new HeroSlider(
      {
        containerEl: document.getElementById('hero-slider'),
        trackEl: document.getElementById('slider-track'),
        dotsEl: document.getElementById('slider-dots'),
        prevBtn: document.getElementById('slider-prev') as HTMLButtonElement | null,
        nextBtn: document.getElementById('slider-next') as HTMLButtonElement | null,
      },
      [
        { title: 'Slide 1', subtitle: 'Sub 1', image: 'a.jpg', ctaText: 'Go 1', ctaHash: '#tours' },
        { title: 'Slide 2', subtitle: 'Sub 2', image: 'b.jpg', ctaText: 'Go 2', ctaHash: '#gallery' },
      ],
      1000,
    );

    slider.mount();
    expect(slider.currentIndex).toBe(0);

    document.getElementById('slider-next')?.click();
    expect(slider.currentIndex).toBe(1);

    document.getElementById('slider-prev')?.click();
    expect(slider.currentIndex).toBe(0);

    document.querySelector<HTMLButtonElement>('[data-dot-index="1"]')?.click();
    expect(slider.currentIndex).toBe(1);

    document.getElementById('hero-slider')?.dispatchEvent(new Event('mouseenter'));
    vi.advanceTimersByTime(2500);
    expect(slider.currentIndex).toBe(1);

    document.getElementById('hero-slider')?.dispatchEvent(new Event('mouseleave'));
    vi.advanceTimersByTime(1000);
    expect(slider.currentIndex).toBe(0);

    expect(document.querySelector('[data-slide-index="1"]')?.hasAttribute('inert')).toBe(true);
    document.getElementById('slider-prev')?.focus();
    vi.advanceTimersByTime(1500);
    expect(slider.currentIndex).toBe(0);
    slider.destroy();
    document.getElementById('slider-next')?.click();
    expect(slider.currentIndex).toBe(0);
    vi.useRealTimers();
  });

  test('AppModal opens, runs onMount, closes on backdrop click, close button, and Escape', () => {
    document.body.innerHTML = `
      <div id="app-modal" hidden>
        <div class="modal__backdrop" data-modal-close="true"></div>
        <h2 id="modal-title"></h2>
        <button id="modal-close-btn"></button>
        <div id="modal-body"></div>
      </div>
    `;

    const modalEl = document.getElementById('app-modal') as HTMLElement;
    const modal = new AppModal(modalEl);
    const onMount = vi.fn();
    modal.open({ title: 'Test Modal', contentHtml: '<p>Hello</p>', onMount });

    expect(modalEl.hidden).toBe(false);
    expect(document.getElementById('modal-title')?.textContent).toBe('Test Modal');
    expect(onMount).toHaveBeenCalledTimes(1);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(modalEl.hidden).toBe(true);

    modal.open({ title: 'Again', contentHtml: '<p>2</p>' });
    document.querySelector<HTMLElement>('[data-modal-close="true"]')?.click();
    expect(modalEl.hidden).toBe(true);

    modal.open({ title: 'Third', contentHtml: '<p>3</p>' });
    document.getElementById('modal-close-btn')?.click();
    expect(modalEl.hidden).toBe(true);
  });

  test('pagination component renders controls and emits page changes', () => {
    document.body.innerHTML = '<div id="pag"></div>';
    const wrap = document.getElementById('pag') as HTMLElement;
    wrap.innerHTML = renderPaginationHtml(
      { currentPage: 2, totalPages: 3, totalItems: 24, startIndex: 11, endIndex: 20 },
      'excursions',
    );
    expect(wrap.textContent).toContain('11–20');

    const onPageChange = vi.fn();
    bindPaginationEvents(wrap, onPageChange);
    wrap.querySelector<HTMLButtonElement>('[data-page="3"]')?.click();
    expect(onPageChange).toHaveBeenCalledWith(3);

    expect(
      renderPaginationHtml({ currentPage: 1, totalPages: 1, totalItems: 0, startIndex: 0, endIndex: 0 }),
    ).toBe('');
  });

  test('navigation helpers render breadcrumbs, active states, booking indicators, and controls', () => {
    document.body.innerHTML = `
      <button id="mobile-menu-toggle" aria-expanded="false"></button>
      <nav id="main-nav">
        <li class="main-nav__item--has-submenu">
          <a id="submenu-trigger" class="main-nav__link" data-route="tours" href="#tours">Tours</a>
        </li>
        <a class="main-nav__link" data-route="calendar" href="#calendar">
          <span id="nav-booking-count">0</span>
        </a>
      </nav>
      <a class="side-menu__link" data-side-route="schedule" href="#schedule">Schedule</a>
      <p id="sidebar-summary-text"></p>
      <ol id="breadcrumbs-list"></ol>
      <div id="breadcrumbs-status"></div>
      <form id="global-search-form"><input id="global-search-input" value="samarkand"></form>
    `;

    renderBreadcrumbs(
      document.getElementById('breadcrumbs-list'),
      document.getElementById('breadcrumbs-status'),
      'schedule',
      {},
      '24 tours',
    );
    expect(document.getElementById('breadcrumbs-list')?.textContent).toContain('Upcoming Schedule');
    expect(document.getElementById('breadcrumbs-status')?.textContent).toBe('24 tours');

    updateActiveNavigation('schedule');
    expect(document.querySelector('[data-route="tours"]')?.classList.contains('main-nav__link--active')).toBe(true);
    expect(document.querySelector('[data-side-route="schedule"]')?.classList.contains('side-menu__link--active')).toBe(true);

    updateBookingIndicators([], {});
    expect(document.getElementById('nav-booking-count')?.textContent).toBe('0');
    expect(document.getElementById('sidebar-summary-text')?.textContent).toContain('No tours registered');

    updateBookingIndicators(
      [
        { tourId: 't2', seats: 1 },
        { tourId: 't1', seats: 2 },
      ],
      {
        t1: { title: 'Registan', date: '2026-12-14', time: '08:00' },
        t2: { title: 'Chimgan', date: '2026-12-20', time: '09:00' },
      },
    );
    expect(document.getElementById('nav-booking-count')?.textContent).toBe('2');
    expect(document.getElementById('sidebar-summary-text')?.textContent).toContain('Registan');

    const onGlobalSearch = vi.fn();
    bindNavigationControls({ onGlobalSearch });

    document.getElementById('mobile-menu-toggle')?.click();
    expect(document.getElementById('main-nav')?.classList.contains('main-nav--open')).toBe(true);

    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 500 });
    document.getElementById('submenu-trigger')?.click();
    expect(document.querySelector('.main-nav__item--has-submenu')?.classList.contains('main-nav__item--open')).toBe(true);

    document.querySelector<HTMLAnchorElement>('[data-route="calendar"]')?.click();
    expect(document.getElementById('main-nav')?.classList.contains('main-nav--open')).toBe(false);

    document.getElementById('global-search-form')?.dispatchEvent(new Event('submit'));
    expect(onGlobalSearch).toHaveBeenCalledWith('samarkand');
  });

  test('tourModals render cards, open details/schedule modal, and register/cancel tours', () => {
    document.body.innerHTML = `
      <div id="toast-container"></div>
      <div id="app-modal" hidden>
        <div class="modal__backdrop" data-modal-close="true"></div>
        <h2 id="modal-title"></h2>
        <button id="modal-close-btn"></button>
        <div id="modal-body"></div>
      </div>
    `;

    const t1: Tour = {
      id: 't1',
      title: 'Samarkand Dawn',
      category: 'cultural',
      type: 'excursion',
      location: 'Samarkand',
      date: '2026-12-14',
      time: '08:00',
      duration: '8h',
      price: 85,
      totalSeats: 10,
      bookedSeats: 6,
      guide: 'Dilnoza',
      rating: 4.9,
      image: 'a.jpg',
      shortDescription: 'Short desc',
      description: 'Full desc',
      meetingPoint: 'Station',
      highlights: ['Highlight 1'],
      schedule: [{ time: '08:00', activity: 'Departure' }],
    };

    const tFull: Tour = {
      id: 't-full',
      title: 'Sold Out Tour',
      category: 'cultural',
      type: 'excursion',
      location: 'Khiva',
      date: '2026-12-18',
      time: '09:00',
      duration: '6h',
      price: 70,
      totalSeats: 5,
      bookedSeats: 5,
      guide: 'Dilnoza',
      rating: 4.8,
      image: 'b.jpg',
      shortDescription: 'Full',
      description: 'Full tour',
      meetingPoint: 'Gate',
      highlights: [],
      schedule: [],
    };

    const store = createStore(null);
    store.setData({
      bureau: {
        name: 'Bureau',
        foundedYear: 2014,
        licenseNumber: 'UZ-1',
        mission: 'Mission',
        aboutParagraphs: [],
        highlights: [],
        stats: [],
        guides: [],
        slides: [],
        offices: [],
        defaultRegistrations: [],
      },
      tours: [t1, tFull],
      gallery: [],
    });

    const cardHtml = renderTourCardHtml(t1, 0);
    expect(cardHtml).toContain('10');
    expect(cardHtml).toContain('4 free places');

    const fullCardHtml = renderTourCardHtml(tFull, 0);
    expect(fullCardHtml).toContain('Sold Out');

    const modal = new AppModal(document.getElementById('app-modal'));
    const onOpenRegister = vi.fn();
    openTourDetailModal({ tourId: 't1', store, modal, onOpenRegister });
    expect(document.getElementById('modal-body')?.textContent).toContain('Departure');
    document.querySelector<HTMLButtonElement>('[data-switch-to-register="t1"]')?.click();
    expect(onOpenRegister).toHaveBeenCalledWith('t1');

    // Open registration modal for sold-out tour -> toast error
    openRegistrationModal({ tourId: 't-full', store, modal });
    expect(document.getElementById('toast-container')?.textContent).toContain('sold out');

    // Open registration modal for available tour & submit invalid then valid form
    openRegistrationModal({ tourId: 't1', store, modal });
    const form = document.getElementById('tour-registration-form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    expect(document.getElementById('reg-form-error')?.textContent).toContain('full name');

    (document.getElementById('reg-fullname') as HTMLInputElement).value = 'Azizbek';
    (document.getElementById('reg-email') as HTMLInputElement).value = 'aziz@example.com';
    (document.getElementById('reg-phone') as HTMLInputElement).value = '+998901234567';
    (document.getElementById('reg-seats') as HTMLSelectElement).value = '2';
    form.dispatchEvent(new Event('submit'));

    expect(store.getState().registrations).toHaveLength(1);
    expect(store.getTourMetrics('t1')?.freeSeats).toBe(2);

    // Reopen details modal and cancel the booking
    openTourDetailModal({ tourId: 't1', store, modal, onOpenRegister });
    document.querySelector<HTMLButtonElement>('[data-cancel-booking]')?.click();
    expect(store.getState().registrations).toHaveLength(0);
    expect(store.getTourMetrics('t1')?.freeSeats).toBe(4);
  });
});
