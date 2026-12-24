import { capitalize, escapeHtml } from '../utils/dom.ts';
import type {
  GalleryFitMode,
  GalleryItem,
  GalleryObjectPosition,
  ModalController,
  Store,
} from '../types/index.ts';

/**
 * 300 x 300 px Photo Gallery View with configurable fit options
 * for original images of different sizes and aspect ratios.
 */

export interface GalleryFitModeOption {
  id: GalleryFitMode;
  label: string;
}

export const GALLERY_FIT_MODES: readonly GalleryFitModeOption[] = [
  { id: 'cover', label: 'Crop to Fill (cover)' },
  { id: 'contain', label: 'Fit Full Image (contain)' },
  { id: 'fill', label: 'Stretch (fill)' },
  { id: 'scale-down', label: 'Original Scale (scale-down)' },
];

export interface GalleryFilterOptions {
  search?: string;
  category?: string;
}

export function filterGalleryItems(
  items: readonly GalleryItem[] = [],
  { search = '', category = 'all' }: GalleryFilterOptions = {},
): GalleryItem[] {
  const query = String(search || '').trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) {
      return false;
    }
    if (query) {
      const text = `${item.title} ${item.location} ${item.category} ${item.orientation} ${item.caption}`.toLowerCase();
      if (!text.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export interface GalleryViewOptions {
  store: Store;
  modal?: ModalController;
}

export function renderGalleryView(
  container: HTMLElement,
  { store, modal }: GalleryViewOptions,
): void {
  const state = store.getState();
  const { gallery, galleryState } = state;
  const {
    fitMode,
    objectPosition,
    category,
    search,
  } = galleryState;

  const filtered = filterGalleryItems(gallery, { search, category });

  const fitButtonsHtml = GALLERY_FIT_MODES
    .map((mode) => `
      <button
        type="button"
        class="gallery-toolbar__mode-btn ${fitMode === mode.id ? 'gallery-toolbar__mode-btn--active' : ''}"
        data-fit-mode="${mode.id}"
        aria-pressed="${fitMode === mode.id ? 'true' : 'false'}"
      >${escapeHtml(mode.label)}</button>
    `)
    .join('');

  const cardsHtml = filtered.length > 0
    ? filtered
      .map((photo) => `
        <figure class="gallery-card">
          <div
            class="gallery-card__frame"
            data-photo-id="${escapeHtml(photo.id)}"
            role="button"
            tabindex="0"
            aria-label="Inspect ${escapeHtml(photo.title)} (${photo.originalWidth} by ${photo.originalHeight} px)"
          >
            <img
              src="${escapeHtml(photo.url)}"
              alt="${escapeHtml(photo.title)}"
              width="300"
              height="300"
              class="gallery-card__img gallery-card__img--${escapeHtml(fitMode)} gallery-card__img--pos-${escapeHtml(objectPosition)}"
              loading="lazy"
            >
            <span class="gallery-card__dim-badge">
              Original: ${photo.originalWidth}&times;${photo.originalHeight}px (${escapeHtml(capitalize(photo.orientation))})
            </span>
          </div>
          <figcaption>
            <h3 class="gallery-card__title">${escapeHtml(photo.title)}</h3>
            <div class="gallery-card__meta">
              <span>${escapeHtml(photo.location)}</span>
              <span class="badge badge--category">${escapeHtml(capitalize(photo.category))}</span>
            </div>
            <p class="gallery-card__caption">${escapeHtml(photo.caption)}</p>
          </figcaption>
        </figure>
      `)
      .join('')
    : `
      <div class="empty-state">
        <h3 class="empty-state__title">No photos match your filter</h3>
        <p class="empty-state__text">Try clearing the search box or switching to All Categories.</p>
      </div>
    `;

  container.innerHTML = `
    <div class="page-section">
      <div class="page-section__header">
        <div>
          <h2 class="page-section__title">Silk Road Photo Gallery (300 &times; 300 px)</h2>
          <p class="page-section__subtitle">
            All thumbnails render in uniform 300 &times; 300 px frames. Choose how panorama, landscape, portrait, and square originals adapt below.
          </p>
        </div>
      </div>

      <section class="gallery-toolbar" aria-label="Gallery image sizing options and filters">
        <div class="gallery-toolbar__group">
          <span class="gallery-toolbar__label">Different Original Sizes &mdash; Fit Option</span>
          <div class="gallery-toolbar__modes" id="gallery-fit-modes">
            ${fitButtonsHtml}
          </div>
        </div>

        <div class="gallery-toolbar__filters">
          <div class="gallery-toolbar__group">
            <label for="gallery-position" class="gallery-toolbar__label">Crop Anchor</label>
            <select id="gallery-position" class="gallery-toolbar__select">
              <option value="center" ${objectPosition === 'center' ? 'selected' : ''}>Center</option>
              <option value="top" ${objectPosition === 'top' ? 'selected' : ''}>Top Focus</option>
              <option value="bottom" ${objectPosition === 'bottom' ? 'selected' : ''}>Bottom Focus</option>
            </select>
          </div>

          <div class="gallery-toolbar__group">
            <label for="gallery-category" class="gallery-toolbar__label">Category</label>
            <select id="gallery-category" class="gallery-toolbar__select">
              <option value="all" ${category === 'all' ? 'selected' : ''}>All (${gallery.length})</option>
              <option value="architecture" ${category === 'architecture' ? 'selected' : ''}>Architecture</option>
              <option value="nature" ${category === 'nature' ? 'selected' : ''}>Nature</option>
              <option value="culture" ${category === 'culture' ? 'selected' : ''}>Culture &amp; Crafts</option>
            </select>
          </div>

          <div class="gallery-toolbar__group">
            <label for="gallery-search" class="gallery-toolbar__label">Search Gallery</label>
            <input
              type="search"
              id="gallery-search"
              class="gallery-toolbar__input"
              placeholder="Location, title..."
              value="${escapeHtml(search)}"
            >
          </div>
        </div>
      </section>

      <section class="gallery-grid" id="gallery-grid-root" aria-label="300 by 300 pixel photo gallery">
        ${cardsHtml}
      </section>
    </div>
  `;

  const modesEl = container.querySelector<HTMLElement>('#gallery-fit-modes');
  if (modesEl) {
    modesEl.addEventListener('click', (event: MouseEvent) => {
      const target = event.target;
      const btn = target instanceof Element ? target.closest<HTMLButtonElement>('[data-fit-mode]') : null;
      if (!btn) {
        return;
      }
      const nextMode = btn.getAttribute('data-fit-mode') as GalleryFitMode | null;
      if (nextMode) {
        store.updateGalleryState({ fitMode: nextMode });
      }
    });
  }

  const posSelect = container.querySelector<HTMLSelectElement>('#gallery-position');
  if (posSelect) {
    posSelect.addEventListener('change', (event: Event) => {
      const target = event.target as HTMLSelectElement;
      store.updateGalleryState({ objectPosition: target.value as GalleryObjectPosition });
    });
  }

  const catSelect = container.querySelector<HTMLSelectElement>('#gallery-category');
  if (catSelect) {
    catSelect.addEventListener('change', (event: Event) => {
      const target = event.target as HTMLSelectElement;
      store.updateGalleryState({ category: target.value });
    });
  }

  const searchInput = container.querySelector<HTMLInputElement>('#gallery-search');
  if (searchInput) {
    searchInput.addEventListener('input', (event: Event) => {
      const target = event.target as HTMLInputElement;
      const cursorPos = target.selectionStart ?? target.value.length;
      store.updateGalleryState({ search: target.value });
      const refreshed = container.querySelector<HTMLInputElement>('#gallery-search');
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(cursorPos, cursorPos);
      }
    });
  }

  const gridRoot = container.querySelector<HTMLElement>('#gallery-grid-root');
  if (gridRoot && modal) {
    const openLightbox = (photoId: string): void => {
      const photo = gallery.find((item) => item.id === photoId);
      if (!photo) {
        return;
      }
      modal.open({
        title: photo.title,
        contentHtml: `
          <div class="lightbox">
            <img src="${escapeHtml(photo.url)}" alt="${escapeHtml(photo.title)}" class="lightbox__img">
            <p class="lightbox__meta">
              <strong>${escapeHtml(photo.location)}</strong> &middot;
              Original size: ${photo.originalWidth} &times; ${photo.originalHeight} px (${escapeHtml(capitalize(photo.orientation))})
            </p>
            <p class="lightbox__meta">${escapeHtml(photo.caption)}</p>
          </div>
        `,
      });
    };

    gridRoot.addEventListener('click', (event: MouseEvent) => {
      const target = event.target;
      const frame = target instanceof Element ? target.closest('[data-photo-id]') : null;
      const photoId = frame?.getAttribute('data-photo-id');
      if (photoId) {
        openLightbox(photoId);
      }
    });

    gridRoot.addEventListener('keydown', (event: KeyboardEvent) => {
      if (event.key === 'Enter' || event.key === ' ') {
        const target = event.target;
        const frame = target instanceof Element ? target.closest('[data-photo-id]') : null;
        const photoId = frame?.getAttribute('data-photo-id');
        if (photoId) {
          event.preventDefault();
          openLightbox(photoId);
        }
      }
    });
  }
}
