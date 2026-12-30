import { loadAllAppData } from './services/api.ts';
import { ErrorHandler } from './services/errorHandler.ts';
import { createStore } from './services/store.ts';
import { buildHash, parseHash } from './services/router.ts';
import { HeroSlider } from './components/slider.ts';
import { AppModal } from './components/modal.ts';
import {
  bindNavigationControls,
  renderBreadcrumbs,
  updateActiveNavigation,
  updateBookingIndicators,
} from './components/navigation.ts';
import {
  openRegistrationModal,
  openTourDetailModal,
} from './components/tourModals.ts';
import { renderAboutView } from './views/aboutView.ts';
import { renderToursView } from './views/toursView.ts';
import { renderScheduleView } from './views/scheduleView.ts';
import { renderCalendarView } from './views/calendarView.ts';
import { renderGalleryView } from './views/galleryView.ts';
import { renderContactsView } from './views/contactsView.ts';
import type {
  AppData,
  ParsedRoute,
  RouteName,
  StorageLike,
  Store,
} from './types/index.ts';

/**
 * Application bootstrapper — orchestrates API loading, error handling, routing, and views.
 */

export interface CreateAppOptions {
  dataLoader?: () => Promise<AppData>;
  storage?: StorageLike;
  win?: Window;
}

export interface AppInstance {
  init: () => Promise<void>;
  store: Store;
  errorHandler: ErrorHandler;
  modal: AppModal;
  loadDataAndMount: () => Promise<void>;
  handleRouteChange: () => void;
  handleGlobalSearch: (query: string) => void;
  renderCurrentView: () => void;
}

export function createApp({
  dataLoader = loadAllAppData,
  storage,
  win = window,
}: CreateAppOptions = {}): AppInstance {
  const errorRegion = document.getElementById('error-region');
  const contentEl = document.getElementById('app-content');
  const breadcrumbsListEl = document.getElementById('breadcrumbs-list');
  const breadcrumbsStatusEl = document.getElementById('breadcrumbs-status');
  const modalEl = document.getElementById('app-modal');

  const errorHandler = new ErrorHandler(errorRegion);
  const store = createStore(storage);
  const modal = new AppModal(modalEl);

  let slider: HeroSlider | null = null;
  let currentRouteState: ParsedRoute = parseHash(win.location.hash);

  function openRegister(tourId: string): void {
    openRegistrationModal({ tourId, store, modal, errorHandler });
  }

  function openDetails(tourId: string): void {
    openTourDetailModal({
      tourId,
      store,
      modal,
      onOpenRegister: openRegister,
    });
  }

  function applyRouteParamsToState(route: RouteName, params: Record<string, string>): boolean {
    if (route === 'tours') {
      store.updateFilters({
        category: params.category || 'all',
        search: typeof params.search === 'string' ? params.search : '',
      });
      return true;
    }
    if (route === 'gallery' && typeof params.search === 'string') {
      store.updateGalleryState({ search: params.search });
      return true;
    }
    if (route === 'schedule' && typeof params.search === 'string') {
      store.updateScheduleFilter({ search: params.search });
      return true;
    }
    return false;
  }

  function renderCurrentView(): void {
    const state = store.getState();
    if (!state.loaded || !contentEl) {
      return;
    }

    const { route, params } = currentRouteState;
    const shell = contentEl.closest<HTMLElement>('.app-shell');
    if (shell && shell.dataset.route !== route) {
      shell.dataset.route = route;
      shell.scrollTop = 0;
      if (route === 'about') {
        slider?.startAutoplay();
      } else {
        slider?.stopAutoplay();
      }
    }
    const totalRegistrations = state.registrations.length;
    const statusText = `${state.tours.length} excursions · ${totalRegistrations} booking(s)`;

    renderBreadcrumbs(breadcrumbsListEl, breadcrumbsStatusEl, route, params, statusText);
    updateActiveNavigation(route);
    updateBookingIndicators(state.registrations, state.toursById);

    try {
      switch (route) {
        case 'tours':
          renderToursView(contentEl, {
            store,
            onOpenDetails: openDetails,
            onOpenRegister: openRegister,
          });
          break;
        case 'schedule':
          renderScheduleView(contentEl, {
            store,
            onOpenDetails: openDetails,
            onOpenRegister: openRegister,
          });
          break;
        case 'calendar':
          renderCalendarView(contentEl, {
            store,
            onOpenDetails: openDetails,
          });
          break;
        case 'gallery':
          renderGalleryView(contentEl, { store, modal });
          break;
        case 'contacts':
          renderContactsView(contentEl, { store });
          break;
        case 'about':
        default:
          renderAboutView(contentEl, {
            store,
            onOpenDetails: openDetails,
            onOpenRegister: openRegister,
          });
          break;
      }
    } catch (renderError) {
      errorHandler.handle(renderError, {
        context: `Render (${route})`,
        onRetry: renderCurrentView,
      });
    }
  }

  function handleRouteChange(): void {
    currentRouteState = parseHash(win.location.hash);
    if (store.getState().loaded) {
      const notified = applyRouteParamsToState(currentRouteState.route, currentRouteState.params);
      if (!notified) {
        renderCurrentView();
      }
      if (contentEl) {
        contentEl.scrollTop = 0;
      }
    }
  }

  function handleGlobalSearch(query: string): void {
    const { route } = currentRouteState;
    if (route === 'gallery') {
      win.location.hash = buildHash('gallery', query ? { search: query } : {});
    } else if (route === 'schedule') {
      win.location.hash = buildHash('schedule', query ? { search: query } : {});
    } else {
      win.location.hash = buildHash('tours', query ? { search: query } : {});
    }
  }

  function renderLoadErrorFallback(retryFn: () => void): void {
    if (!contentEl) {
      return;
    }
    contentEl.innerHTML = `
      <div class="empty-state">
        <h2 class="empty-state__title">Could not load Silk Way Tourism Bureau data</h2>
        <p class="empty-state__text">Make sure the site is served over HTTP and try reloading the API data.</p>
        <button type="button" class="btn btn--primary" id="fallback-retry-btn">Retry Loading Data</button>
      </div>
    `;
    const btn = contentEl.querySelector<HTMLButtonElement>('#fallback-retry-btn');
    if (btn) {
      btn.addEventListener('click', retryFn);
    }
  }

  async function loadDataAndMount(): Promise<void> {
    errorHandler.clear();
    try {
      const payload = await dataLoader();
      store.setData(payload);

      if (slider) {
        slider.destroy();
      }
      slider = new HeroSlider(
        {
          containerEl: document.getElementById('hero-slider'),
          trackEl: document.getElementById('slider-track'),
          dotsEl: document.getElementById('slider-dots'),
          prevBtn: document.getElementById('slider-prev') as HTMLButtonElement | null,
          nextBtn: document.getElementById('slider-next') as HTMLButtonElement | null,
        },
        payload.bureau.slides || [],
      );
      slider.mount();
      if (currentRouteState.route !== 'about') {
        slider.stopAutoplay();
      }

      currentRouteState = parseHash(win.location.hash);
      const notified = applyRouteParamsToState(currentRouteState.route, currentRouteState.params);
      if (!notified) {
        renderCurrentView();
      }
    } catch (err) {
      errorHandler.handle(err, {
        context: 'Initial Data Load',
        onRetry: () => {
          void loadDataAndMount();
        },
      });
      renderLoadErrorFallback(() => {
        void loadDataAndMount();
      });
    }
  }

  async function init(): Promise<void> {
    errorHandler.installGlobalListeners(win);
    bindNavigationControls({ onGlobalSearch: handleGlobalSearch });
    store.subscribe(() => renderCurrentView());
    win.addEventListener('hashchange', handleRouteChange);
    await loadDataAndMount();
  }

  return {
    init,
    store,
    errorHandler,
    modal,
    loadDataAndMount,
    handleRouteChange,
    handleGlobalSearch,
    renderCurrentView,
  };
}
