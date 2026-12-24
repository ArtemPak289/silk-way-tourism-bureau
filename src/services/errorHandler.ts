import { ApiError } from './api.ts';
import { escapeHtml } from '../utils/dom.ts';
import type {
  ErrorEntry,
  ErrorHandleOptions,
  NormalizedError,
} from '../types/index.ts';

/**
 * Centralized application error handling mechanism.
 */

export function normalizeError(error: unknown): NormalizedError {
  if (error instanceof ApiError) {
    return {
      title: error.status ? `API Error (${error.status})` : 'Network Error',
      message: error.message || 'Unable to load requested data from the server.',
      code: error.status || 'NETWORK',
      recoverable: true,
    };
  }

  if (error instanceof Error) {
    return {
      title: error.name === 'ValidationError' ? 'Validation Issue' : 'Application Error',
      message: error.message || 'An unexpected error occurred.',
      code: error.name || 'ERROR',
      recoverable: true,
    };
  }

  return {
    title: 'Unexpected Error',
    message: typeof error === 'string' && error.trim()
      ? error
      : 'Something went wrong. Please try again.',
    code: 'UNKNOWN',
    recoverable: true,
  };
}

export class ErrorHandler {
  private regionElement: HTMLElement | null;
  private history: ErrorEntry[] = [];
  private listenersInstalled = false;

  constructor(regionElement: HTMLElement | null = null) {
    this.regionElement = regionElement;
  }

  setRegion(regionElement: HTMLElement | null): void {
    this.regionElement = regionElement;
  }

  getHistory(): ErrorEntry[] {
    return [...this.history];
  }

  clear(): void {
    if (this.regionElement) {
      this.regionElement.innerHTML = '';
    }
  }

  handle(error: unknown, { context = 'Application', onRetry = null }: ErrorHandleOptions = {}): ErrorEntry {
    const normalized = normalizeError(error);
    const entry: ErrorEntry = {
      ...normalized,
      context,
      timestamp: new Date().toISOString(),
    };

    this.history.push(entry);
    console.error(`[${context}] ${entry.title}: ${entry.message}`, error);

    if (this.regionElement) {
      this.renderBanner(entry, onRetry);
    }

    return entry;
  }

  renderBanner(entry: ErrorEntry, onRetry: (() => void) | null = null): void {
    if (!this.regionElement) {
      return;
    }

    const retryMarkup = typeof onRetry === 'function'
      ? '<button type="button" class="btn btn--outline btn--sm" data-error-retry="true">Retry</button>'
      : '';

    this.regionElement.innerHTML = `
      <div class="error-banner" role="alert">
        <div class="error-banner__content">
          <span class="error-banner__title">${escapeHtml(entry.title)} &mdash; ${escapeHtml(entry.context)}</span>
          <span>${escapeHtml(entry.message)}</span>
        </div>
        <div class="error-banner__actions">
          ${retryMarkup}
          <button type="button" class="btn btn--danger btn--sm" data-error-dismiss="true">Dismiss</button>
        </div>
      </div>
    `;

    const dismissBtn = this.regionElement.querySelector<HTMLButtonElement>('[data-error-dismiss="true"]');
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => this.clear());
    }

    const retryBtn = this.regionElement.querySelector<HTMLButtonElement>('[data-error-retry="true"]');
    if (retryBtn && typeof onRetry === 'function') {
      retryBtn.addEventListener('click', () => {
        this.clear();
        onRetry();
      });
    }
  }

  installGlobalListeners(targetWindow: Pick<Window, 'addEventListener'> = window): void {
    if (this.listenersInstalled || !targetWindow || typeof targetWindow.addEventListener !== 'function') {
      return;
    }

    targetWindow.addEventListener('error', (event: Event) => {
      const errEvent = event as ErrorEvent;
      this.handle(errEvent.error || errEvent.message, { context: 'Runtime' });
    });

    targetWindow.addEventListener('unhandledrejection', (event: Event) => {
      const rejectionEvent = event as PromiseRejectionEvent;
      this.handle(rejectionEvent.reason, { context: 'Async Task' });
    });

    this.listenersInstalled = true;
  }
}
