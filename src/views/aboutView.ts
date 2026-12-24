import { escapeHtml } from '../utils/dom.ts';
import { renderTourCardHtml } from '../components/tourModals.ts';
import { sortTours } from '../utils/tours.ts';
import type { Store } from '../types/index.ts';

/**
 * About Bureau view — bureau heritage, stats, guides, and featured upcoming excursions.
 */

export interface AboutViewOptions {
  store: Store;
  onOpenDetails?: (tourId: string) => void;
  onOpenRegister?: (tourId: string) => void;
}

export function renderAboutView(
  container: HTMLElement,
  { store, onOpenDetails, onOpenRegister }: AboutViewOptions,
): void {
  const state = store.getState();
  const bureau = state.bureau;

  if (!bureau) {
    container.innerHTML = '<div class="empty-state"><h2 class="empty-state__title">Bureau details unavailable</h2></div>';
    return;
  }

  const regMap = store.getRegistrationsByTourId();
  const featuredTours = sortTours(state.tours, 'date-asc', regMap).slice(0, 3);

  const paragraphsHtml = (bureau.aboutParagraphs || [])
    .map((text) => `<p class="bureau-hero__text">${escapeHtml(text)}</p>`)
    .join('');

  const statsHtml = (bureau.stats || [])
    .map((stat) => `
      <div class="stats-grid__card">
        <span class="stats-grid__value">${escapeHtml(stat.value)}</span>
        <span class="stats-grid__label">${escapeHtml(stat.label)}</span>
      </div>
    `)
    .join('');

  const highlightsHtml = (bureau.highlights || [])
    .map((item) => `
      <article class="highlights-grid__card">
        <h3 class="highlights-grid__title">${escapeHtml(item.title)}</h3>
        <p class="highlights-grid__desc">${escapeHtml(item.description)}</p>
      </article>
    `)
    .join('');

  const guidesHtml = (bureau.guides || [])
    .map((guide) => `
      <article class="guides-grid__card">
        <h3 class="guides-grid__name">${escapeHtml(guide.name)}</h3>
        <p class="guides-grid__role">${escapeHtml(guide.role)}</p>
        <p class="guides-grid__meta">${escapeHtml(guide.specialty)}</p>
        <p class="guides-grid__meta">
          <strong>${escapeHtml(guide.experienceYears)} yrs experience</strong> &middot;
          ${escapeHtml((guide.languages || []).join(', '))}
        </p>
      </article>
    `)
    .join('');

  const featuredHtml = featuredTours
    .map((tour) => renderTourCardHtml(tour, regMap[tour.id] || 0))
    .join('');

  container.innerHTML = `
    <div class="page-section">
      <section class="bureau-hero" aria-label="About Silk Way Tourism Bureau">
        <div>
          <span class="bureau-hero__eyebrow">Est. ${escapeHtml(bureau.foundedYear)} &middot; License ${escapeHtml(bureau.licenseNumber)}</span>
          <h2 class="bureau-hero__title">${escapeHtml(bureau.name)}</h2>
          <p class="bureau-hero__lead">${escapeHtml(bureau.mission)}</p>
          ${paragraphsHtml}
          <div class="bureau-hero__actions">
            <a href="#tours" class="btn btn--primary">Browse All Excursions &amp; Events</a>
            <a href="#schedule" class="btn btn--outline">View Live Schedule</a>
            <a href="#calendar" class="btn btn--accent">My Registered Calendar</a>
          </div>
        </div>
        <div class="stats-grid" aria-label="Bureau statistics">
          ${statsHtml}
        </div>
      </section>

      <section aria-label="Why travel with us">
        <div class="page-section__header">
          <div>
            <h2 class="page-section__title">Why Travel With Silk Way Bureau</h2>
            <p class="page-section__subtitle">Transparent seat availability, licensed specialists, and curated small-group departures.</p>
          </div>
        </div>
        <div class="highlights-grid">${highlightsHtml}</div>
      </section>

      <section aria-label="Next upcoming excursions">
        <div class="page-section__header">
          <div>
            <h2 class="page-section__title">Next Departures</h2>
            <p class="page-section__subtitle">Live seat counts updated instantaneously as guests register.</p>
          </div>
          <a href="#tours" class="btn btn--outline btn--sm">See All ${state.tours.length} Tours &rarr;</a>
        </div>
        <div class="tours-grid" id="about-featured-tours">${featuredHtml}</div>
      </section>

      <section aria-label="Meet our guides">
        <div class="page-section__header">
          <div>
            <h2 class="page-section__title">Meet Our Lead Specialists</h2>
            <p class="page-section__subtitle">Historians, alpine experts, and culinary curators leading our small-group journeys.</p>
          </div>
        </div>
        <div class="guides-grid">${guidesHtml}</div>
      </section>
    </div>
  `;

  const grid = container.querySelector<HTMLElement>('#about-featured-tours');
  if (grid) {
    grid.addEventListener('click', (event: MouseEvent) => {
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
