import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ApiError } from '../src/services/api.ts';
import { ErrorHandler, normalizeError } from '../src/services/errorHandler.ts';

describe('errorHandler service', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('normalizeError handles ApiError, ValidationError, Error, string, and unknown values', () => {
    expect(normalizeError(new ApiError('Not found', { status: 404 }))).toMatchObject({
      title: 'API Error (404)',
      code: 404,
    });
    expect(normalizeError(new ApiError('Down', { status: 0 }))).toMatchObject({
      title: 'Network Error',
      code: 'NETWORK',
    });

    const valErr = new Error('Invalid email');
    valErr.name = 'ValidationError';
    expect(normalizeError(valErr)).toMatchObject({
      title: 'Validation Issue',
      message: 'Invalid email',
    });

    expect(normalizeError(new Error('Crash'))).toMatchObject({
      title: 'Application Error',
      message: 'Crash',
    });

    expect(normalizeError('Custom failure')).toMatchObject({
      title: 'Unexpected Error',
      message: 'Custom failure',
    });

    expect(normalizeError(null)).toMatchObject({
      code: 'UNKNOWN',
    });
  });

  test('ErrorHandler records history, renders dismissible & retryable banners, and clears cleanly', () => {
    document.body.innerHTML = '<div id="err-box"></div>';
    const region = document.getElementById('err-box');
    const handler = new ErrorHandler();
    handler.setRegion(region);

    const onRetry = vi.fn();
    handler.handle(new ApiError('Timeout', { status: 408 }), {
      context: 'Load Tours',
      onRetry,
    });

    expect(handler.getHistory()).toHaveLength(1);
    expect(region?.textContent).toContain('API Error (408)');
    expect(region?.textContent).toContain('Load Tours');

    region?.querySelector<HTMLButtonElement>('[data-error-retry="true"]')?.click();
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(region?.innerHTML).toBe('');

    handler.handle(new Error('Boom'), { context: 'Render' });
    region?.querySelector<HTMLButtonElement>('[data-error-dismiss="true"]')?.click();
    expect(region?.innerHTML).toBe('');
  });

  test('ErrorHandler installs global window error & unhandledrejection listeners once', () => {
    const listeners: Record<string, (event: Event) => void> = {};
    const fakeWin = {
      addEventListener: vi.fn((event: string, cb: EventListenerOrEventListenerObject) => {
        if (typeof cb === 'function') {
          listeners[event] = cb;
        }
      }),
    };
    const handler = new ErrorHandler();
    handler.installGlobalListeners(fakeWin);
    handler.installGlobalListeners(fakeWin);

    expect(fakeWin.addEventListener).toHaveBeenCalledTimes(2);
    listeners.error({ error: new Error('Runtime crash') } as unknown as Event);
    listeners.unhandledrejection({ reason: 'Promise rejected' } as unknown as Event);

    expect(handler.getHistory()).toHaveLength(2);
    expect(handler.getHistory()[0].context).toBe('Runtime');
    expect(handler.getHistory()[1].context).toBe('Async Task');
  });
});
