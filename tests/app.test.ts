import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createApp } from '../src/app.ts';
import { filterGalleryItems } from '../src/views/galleryView.ts';
import { buildOpenStreetMapEmbedUrl, validateContactForm } from '../src/views/contactsView.ts';
import type { AppData } from '../src/types/index.ts';

const MOCK_PAYLOAD: AppData = {
  bureau: {
    name: 'Silk Way Tourism Bureau',
    foundedYear: 2014,
    licenseNumber: 'UZ-TB-2026-0419',
    mission: 'Connecting travelers with Silk Road heritage.',
    aboutParagraphs: ['Paragraph one.'],
    stats: [{ label: 'Years', value: '12+' }],
    highlights: [{ title: 'Small Groups', description: 'Capped seating.' }],
    guides: [{ name: 'Dilnoza', role: 'Historian', specialty: 'Samarkand', experienceYears: 11, languages: ['EN'] }],
    slides: [
      { title: 'Registan', subtitle: 'Golden hour', image: 'r.jpg', ctaText: 'Explore', ctaHash: '#tours' },
    ],
    offices: [
      {
        id: 'office-tashkent',
        name: 'Tashkent Bureau',
        address: '107B Amir Temur Ave',
        phone: '+998712384510',
        email: 'hello@silkwaybureau.uz',
        hours: '09:00-19:00',
        lat: 41.3385,
        lng: 69.2846,
        bbox: '69.2696,41.3285,69.2996,41.3485',
      },
      {
        id: 'office-samarkand',
        name: 'Samarkand Desk',
        address: '14 Registan St',
        phone: '+998662351890',
        email: 'samarkand@silkwaybureau.uz',
        hours: '08:30-19:30',
        lat: 39.6542,
        lng: 66.9757,
        bbox: '66.9607,39.6442,66.9907,39.6642',
      },
    ],
    defaultRegistrations: [
      {
        bookingId: 'SWB-1',
        tourId: 'tour-01',
        seats: 2,
        fullName: 'Guest',
        email: 'guest@example.com',
        phone: '+998901234567',
      },
      {
        bookingId: 'SWB-2',
        tourId: 'tour-02',
        seats: 1,
        fullName: 'Guest',
        email: 'guest@example.com',
        phone: '+998901234567',
      },
    ],
  },
  tours: Array.from({ length: 12 }, (_, idx) => ({
    id: `tour-${String(idx + 1).padStart(2, '0')}`,
    title: idx === 0 ? 'Registan Dawn' : `Excursion ${idx + 1}`,
    category: idx % 2 === 0 ? 'cultural' : 'nature',
    type: idx % 3 === 0 ? 'event' : 'excursion',
    location: idx === 0 ? 'Samarkand' : 'Tashkent',
    date: `2026-12-${String(14 + idx).padStart(2, '0')}`,
    time: '09:00',
    duration: '5 hours',
    price: 40 + idx * 10,
    totalSeats: 14,
    bookedSeats: 6,
    guide: 'Dilnoza',
    rating: 4.9,
    image: 'tour.jpg',
    shortDescription: 'Curated small group trip.',
    description: 'Detailed itinerary description.',
    meetingPoint: 'Central Station',
    highlights: ['Licensed guide'],
    schedule: [{ time: '09:00', activity: 'Departure' }],
  })),
  gallery: [
    {
      id: 'gal-1',
      title: 'Registan Panorama',
      location: 'Samarkand',
      category: 'architecture',
      orientation: 'panorama',
      originalWidth: 960,
      originalHeight: 400,
      url: 'registan.jpg',
      caption: 'Wide golden view',
    },
    {
      id: 'gal-2',
      title: 'Bukhara Portrait',
      location: 'Bukhara',
      category: 'architecture',
      orientation: 'portrait',
      originalWidth: 480,
      originalHeight: 720,
      url: 'bukhara.jpg',
      caption: 'Vertical tower view',
    },
  ],
};

function setupAppDom(): void {
  document.body.innerHTML = `
    <header id="site-header">
      <section id="hero-slider">
        <div id="slider-track"></div>
        <button id="slider-prev"></button>
        <button id="slider-next"></button>
        <div id="slider-dots"></div>
      </section>
      <button id="mobile-menu-toggle"></button>
      <nav id="main-nav">
        <a class="main-nav__link" data-route="about" href="#about">About</a>
        <li class="main-nav__item--has-submenu">
          <a id="submenu-trigger" class="main-nav__link" data-route="tours" href="#tours">Tours</a>
        </li>
        <a class="main-nav__link" data-route="calendar" href="#calendar">
          <span id="nav-booking-count">0</span>
        </a>
        <a class="main-nav__link" data-route="gallery" href="#gallery">Gallery</a>
        <a class="main-nav__link" data-route="contacts" href="#contacts">Contacts</a>
      </nav>
      <form id="global-search-form"><input id="global-search-input" value=""></form>
    </header>
    <aside id="side-menu">
      <a class="side-menu__link" data-side-route="about" href="#about">About</a>
      <p id="sidebar-summary-text"></p>
    </aside>
    <main>
      <ol id="breadcrumbs-list"></ol>
      <div id="breadcrumbs-status"></div>
      <div id="error-region"></div>
      <div id="app-content"></div>
    </main>
    <div id="toast-container"></div>
    <div id="app-modal" hidden>
      <div class="modal__backdrop" data-modal-close="true"></div>
      <h2 id="modal-title"></h2>
      <button id="modal-close-btn"></button>
      <div id="modal-body"></div>
    </div>
  `;
}

describe('views and main application orchestration', () => {
  beforeEach(() => {
    window.location.hash = '#about';
    setupAppDom();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('helper functions filterGalleryItems, buildOpenStreetMapEmbedUrl, and validateContactForm work', () => {
    expect(filterGalleryItems(MOCK_PAYLOAD.gallery, { search: 'bukhara' })).toHaveLength(1);
    expect(filterGalleryItems(MOCK_PAYLOAD.gallery, { category: 'nature' })).toHaveLength(0);

    const url = buildOpenStreetMapEmbedUrl(MOCK_PAYLOAD.bureau.offices[0]);
    expect(url).toContain('openstreetmap.org/export/embed.html');
    expect(url).toContain('41.3385');

    expect(validateContactForm({ name: 'A', email: 'bad', message: 'short' }).valid).toBe(false);
    expect(
      validateContactForm({
        name: 'Azizbek',
        email: 'aziz@example.com',
        message: 'Hello, I would like to ask about group tours.',
      }).valid,
    ).toBe(true);
  });

  test('createApp boots, navigates all 6 views, and handles interactions cleanly', async () => {
    const app = createApp({
      dataLoader: vi.fn().mockResolvedValue(MOCK_PAYLOAD),
      storage: null,
    });
    await app.init();

    const modalEl = document.getElementById('app-modal') as HTMLElement;

    // 1. About View
    expect(document.getElementById('app-content')?.textContent).toContain('Silk Way Tourism Bureau');
    document.querySelector<HTMLButtonElement>('#about-featured-tours [data-action="details"]')?.click();
    expect(modalEl.hidden).toBe(false);
    app.modal.close();

    // 2. Tours View — pagination (10 items on page 1, 2 on page 2), filter, sort, search, actions
    window.location.hash = '#tours';
    app.handleRouteChange();
    expect(document.querySelectorAll('.tour-card')).toHaveLength(10);

    document.querySelector<HTMLButtonElement>('#tours-catalog-grid [data-action="details"]')?.click();
    expect(modalEl.hidden).toBe(false);
    app.modal.close();

    document.querySelector<HTMLButtonElement>('#tours-catalog-grid [data-action="register"]')?.click();
    expect(modalEl.hidden).toBe(false);
    app.modal.close();

    document.querySelector<HTMLButtonElement>('.pagination__btn[data-page="2"]')?.click();
    expect(document.querySelectorAll('.tour-card')).toHaveLength(2);

    const catSelect = document.getElementById('tours-category') as HTMLSelectElement;
    catSelect.value = 'cultural';
    catSelect.dispatchEvent(new Event('change'));
    expect(document.querySelectorAll('.tour-card')).toHaveLength(6);

    const toursSearch = document.getElementById('tours-search') as HTMLInputElement;
    toursSearch.value = 'zzzz-no-match';
    toursSearch.dispatchEvent(new Event('input'));
    expect(document.querySelectorAll('.tour-card')).toHaveLength(0);
    document.getElementById('empty-reset-filters')?.click();
    expect(document.querySelectorAll('.tour-card')).toHaveLength(10);

    document.getElementById('reset-filters-btn')?.click();
    expect(document.querySelectorAll('.tour-card')).toHaveLength(10);

    // 3. Schedule View — search, category filter, itinerary & register buttons, global search
    window.location.hash = '#schedule';
    app.handleRouteChange();
    expect(document.getElementById('app-content')?.textContent).toContain('Excursions & Events Schedule');
    app.handleGlobalSearch('Registan');
    app.handleRouteChange();
    expect(document.querySelectorAll('.schedule-row')).toHaveLength(1);

    document.querySelector<HTMLButtonElement>('#schedule-list-root [data-action="details"]')?.click();
    expect(modalEl.hidden).toBe(false);
    app.modal.close();
    document.querySelector<HTMLButtonElement>('#schedule-list-root [data-action="register"]')?.click();
    expect(modalEl.hidden).toBe(false);
    app.modal.close();

    const schedCat = document.getElementById('schedule-category') as HTMLSelectElement;
    schedCat.value = 'cultural';
    schedCat.dispatchEvent(new Event('change'));
    const schedSearch = document.getElementById('schedule-search') as HTMLInputElement;
    schedSearch.value = '';
    schedSearch.dispatchEvent(new Event('input'));
    expect(document.querySelectorAll('.schedule-row').length).toBeGreaterThan(1);

    // 4. Calendar View — month nav, Today, details modal, cancel
    window.location.hash = '#calendar';
    app.handleRouteChange();
    expect(document.getElementById('app-content')?.textContent).toContain('My Registered Tours Calendar');
    expect(document.querySelectorAll('.calendar-day--has-events')).toHaveLength(2);

    document.getElementById('cal-next-month')?.click();
    expect(document.querySelector('.calendar-panel__month')?.textContent).toContain('January 2027');
    document.getElementById('cal-today-btn')?.click();
    document.getElementById('cal-prev-month')?.click();
    app.store.updateCalendarState({ year: 2026, month: 11, selectedDate: '2026-12-14' });

    document.querySelector<HTMLButtonElement>('[data-calendar-date="2026-12-14"]')?.click();
    document.querySelector<HTMLButtonElement>('[data-cal-action="details"]')?.click();
    expect(modalEl.hidden).toBe(false);
    app.modal.close();

    document.querySelector<HTMLButtonElement>('[data-cal-action="cancel"]')?.click();
    expect(app.store.getState().registrations).toHaveLength(1);

    // 5. Gallery View (300x300 frames + fit modes + position + category + search + keyboard lightbox)
    window.location.hash = '#gallery';
    app.handleRouteChange();
    expect(document.querySelectorAll('.gallery-card__frame')).toHaveLength(2);
    document.querySelector<HTMLButtonElement>('[data-fit-mode="contain"]')?.click();
    expect(document.querySelector('.gallery-card__img--contain')).not.toBeNull();

    const galPos = document.getElementById('gallery-position') as HTMLSelectElement;
    galPos.value = 'top';
    galPos.dispatchEvent(new Event('change'));
    expect(document.querySelector('.gallery-card__img--pos-top')).not.toBeNull();

    const galCat = document.getElementById('gallery-category') as HTMLSelectElement;
    galCat.value = 'architecture';
    galCat.dispatchEvent(new Event('change'));

    const galSearch = document.getElementById('gallery-search') as HTMLInputElement;
    galSearch.value = 'Registan';
    galSearch.dispatchEvent(new Event('input'));
    expect(document.querySelectorAll('.gallery-card__frame')).toHaveLength(1);

    app.handleGlobalSearch('Registan');
    app.handleRouteChange();

    const frame = document.querySelector<HTMLElement>('[data-photo-id="gal-1"]') as HTMLElement;
    frame.click();
    expect(modalEl.hidden).toBe(false);
    expect(document.getElementById('modal-body')?.textContent).toContain('960');
    app.modal.close();

    frame.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(modalEl.hidden).toBe(false);
    app.modal.close();

    // 6. Contacts View (office tabs + OpenStreetMap iframe + form validation)
    window.location.hash = '#contacts';
    app.handleRouteChange();
    expect(document.querySelector('iframe.map-panel__frame')?.getAttribute('src')).toContain('41.3385');
    document.querySelector<HTMLButtonElement>('[data-office-id="office-samarkand"]')?.click();
    expect(document.querySelector('iframe.map-panel__frame')?.getAttribute('src')).toContain('39.6542');

    const contactForm = document.getElementById('contact-inquiry-form') as HTMLFormElement;
    contactForm.dispatchEvent(new Event('submit'));
    expect(document.getElementById('contact-form-error')?.textContent).toContain('name');

    (document.getElementById('contact-name') as HTMLInputElement).value = 'Madina';
    (document.getElementById('contact-email') as HTMLInputElement).value = 'madina@example.com';
    (document.getElementById('contact-message') as HTMLTextAreaElement).value = 'Interested in booking a private Samarkand tour.';
    contactForm.dispatchEvent(new Event('submit'));
    expect(document.getElementById('toast-container')?.textContent).toContain('received');

    // Global search routing
    app.handleGlobalSearch('khiva');
    expect(window.location.hash).toBe('#tours?search=khiva');
  });

  test('createApp handles API load errors gracefully with retry fallback', async () => {
    const dataLoader = vi
      .fn()
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce(MOCK_PAYLOAD);

    const app = createApp({ dataLoader, storage: null });
    await app.init();

    expect(document.getElementById('error-region')?.textContent).toContain('Network down');
    expect(document.getElementById('app-content')?.textContent).toContain('Could not load');

    document.getElementById('fallback-retry-btn')?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(app.store.getState().loaded).toBe(true);
    expect(document.getElementById('error-region')?.innerHTML).toBe('');
  });
});
