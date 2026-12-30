import { escapeHtml } from '../utils/dom.ts';
import type { HeroSlide } from '../types/index.ts';

/**
 * Reusable Hero Image Slider component with autoplay, prev/next buttons, and dot controls.
 */

export interface HeroSliderElements {
  containerEl: HTMLElement | null;
  trackEl: HTMLElement | null;
  dotsEl: HTMLElement | null;
  prevBtn: HTMLButtonElement | null;
  nextBtn: HTMLButtonElement | null;
}

export class HeroSlider {
  private readonly trackEl: HTMLElement | null;
  private readonly dotsEl: HTMLElement | null;
  private readonly prevBtn: HTMLButtonElement | null;
  private readonly nextBtn: HTMLButtonElement | null;
  private readonly containerEl: HTMLElement | null;
  private readonly slides: readonly HeroSlide[];
  private readonly intervalMs: number;
  private readonly listeners = new AbortController();
  private hovering = false;
  private focused = false;
  private timerId: number | null = null;
  public currentIndex = 0;

  constructor(elements: HeroSliderElements, slides: readonly HeroSlide[] = [], intervalMs = 5500) {
    this.trackEl = elements.trackEl;
    this.dotsEl = elements.dotsEl;
    this.prevBtn = elements.prevBtn;
    this.nextBtn = elements.nextBtn;
    this.containerEl = elements.containerEl;
    this.slides = Array.isArray(slides) ? slides : [];
    this.intervalMs = intervalMs;
  }

  mount(): void {
    if (!this.trackEl || this.slides.length === 0) {
      return;
    }

    this.render();
    this.bindEvents();
    this.startAutoplay();
  }

  render(): void {
    if (!this.trackEl) {
      return;
    }

    this.trackEl.innerHTML = this.slides
      .map((slide, index) => `
        <article
          class="hero-slider__slide ${index === this.currentIndex ? 'hero-slider__slide--active' : ''}"
          ${index === this.currentIndex ? '' : 'inert'}
          data-slide-index="${index}"
          aria-hidden="${index === this.currentIndex ? 'false' : 'true'}"
        >
          <img
            fetchpriority="${index === 0 ? 'high' : 'low'}"
            src="${escapeHtml(slide.image)}"
            alt="${escapeHtml(slide.alt || slide.title)}"
            class="hero-slider__img"
          >
          <div class="hero-slider__overlay">
            <div class="hero-slider__content">
              <span class="hero-slider__kicker">Uzbekistan &nbsp; / &nbsp; Silk Road journeys</span>
              <h1 class="hero-slider__title">${escapeHtml(slide.title)}</h1>
              <p class="hero-slider__subtitle">${escapeHtml(slide.subtitle)}</p>
              <a href="${escapeHtml(slide.ctaHash || '#tours')}" class="hero-slider__cta">
                ${escapeHtml(slide.ctaText || 'Explore Excursions')}
              </a>
            </div>
          </div>
        </article>
      `)
      .join('');

    if (this.dotsEl) {
      this.dotsEl.innerHTML = this.slides
        .map((slide, index) => `
          <button
            type="button"
            class="hero-slider__dot ${index === this.currentIndex ? 'hero-slider__dot--active' : ''}"
            data-dot-index="${index}"
            role="tab"
            aria-selected="${index === this.currentIndex ? 'true' : 'false'}"
            aria-label="Go to slide ${index + 1}: ${escapeHtml(slide.title)}"
          ></button>
        `)
        .join('');
    }
  }

  bindEvents(): void {
    const options = { signal: this.listeners.signal };
    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', () => {
        this.prev();
        this.restartAutoplay();
      }, options);
    }

    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', () => {
        this.next();
        this.restartAutoplay();
      }, options);
    }

    if (this.dotsEl) {
      this.dotsEl.addEventListener('click', (event: MouseEvent) => {
        const target = event.target;
        const dot = target instanceof Element ? target.closest('[data-dot-index]') : null;
        if (!dot) {
          return;
        }
        const index = Number(dot.getAttribute('data-dot-index'));
        this.goTo(index);
        this.restartAutoplay();
      }, options);
    }

    if (this.containerEl) {
      this.containerEl.addEventListener('mouseenter', () => {
        this.hovering = true;
        this.stopAutoplay();
      }, options);
      this.containerEl.addEventListener('mouseleave', () => {
        this.hovering = false;
        this.startAutoplay();
      }, options);
      this.containerEl.addEventListener('focusin', () => {
        this.focused = true;
        this.stopAutoplay();
      }, options);
      this.containerEl.addEventListener('focusout', () => {
        this.focused = false;
        this.startAutoplay();
      }, options);
    }
  }

  destroy(): void {
    this.stopAutoplay();
    this.listeners.abort();
  }

  goTo(index: number): void {
    if (this.slides.length === 0) {
      return;
    }
    const normalized = ((index % this.slides.length) + this.slides.length) % this.slides.length;
    this.currentIndex = normalized;

    const slideNodes = this.trackEl ? this.trackEl.querySelectorAll('.hero-slider__slide') : [];
    slideNodes.forEach((node, idx) => {
      const active = idx === this.currentIndex;
      node.classList.toggle('hero-slider__slide--active', active);
      node.toggleAttribute('inert', !active);
      node.setAttribute('aria-hidden', active ? 'false' : 'true');
    });

    const dotNodes = this.dotsEl ? this.dotsEl.querySelectorAll('.hero-slider__dot') : [];
    dotNodes.forEach((dot, idx) => {
      const active = idx === this.currentIndex;
      dot.classList.toggle('hero-slider__dot--active', active);
      dot.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }

  next(): void {
    this.goTo(this.currentIndex + 1);
  }

  prev(): void {
    this.goTo(this.currentIndex - 1);
  }

  startAutoplay(): void {
    if (this.hovering || this.focused || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    if (this.slides.length <= 1 || this.intervalMs <= 0) {
      return;
    }
    this.stopAutoplay();
    this.timerId = window.setInterval(() => this.next(), this.intervalMs);
  }

  stopAutoplay(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  restartAutoplay(): void {
    this.stopAutoplay();
    this.startAutoplay();
  }
}
