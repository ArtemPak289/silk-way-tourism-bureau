import { describe, expect, test, vi } from 'vitest';
import {
  capitalize,
  escapeHtml,
  formatDate,
  formatPrice,
  showToast,
} from '../src/utils/dom.ts';

describe('dom utils', () => {
  test('escapeHtml escapes special HTML characters safely', () => {
    expect(escapeHtml('<script>"alert(\'xss\')&"</script>')).toBe(
      '&lt;script&gt;&quot;alert(&#39;xss&#39;)&amp;&quot;&lt;/script&gt;',
    );
    expect(escapeHtml(null)).toBe('');
    expect(escapeHtml(undefined)).toBe('');
  });

  test('formatPrice formats numeric prices and handles invalid values', () => {
    expect(formatPrice(85)).toBe('$85');
    expect(formatPrice('120.4')).toBe('$120');
    expect(formatPrice('invalid')).toBe('$0');
  });

  test('formatDate formats valid ISO dates and falls back gracefully', () => {
    expect(formatDate('2026-12-14')).toContain('Dec 14, 2026');
    expect(formatDate('')).toBe('Date TBD');
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });

  test('capitalize capitalizes first letter cleanly', () => {
    expect(capitalize('cultural')).toBe('Cultural');
    expect(capitalize('  nature ')).toBe('Nature');
    expect(capitalize('')).toBe('');
  });

  test('showToast creates, dismisses, and auto-removes notifications', () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="toast-container"></div>';

    const toast = showToast('Booking confirmed!', 'success', 2000);
    expect(toast).not.toBeNull();
    expect(document.querySelectorAll('.toast')).toHaveLength(1);
    expect(toast?.textContent).toContain('Booking confirmed!');

    vi.advanceTimersByTime(2000);
    expect(document.querySelectorAll('.toast')).toHaveLength(0);

    const persistentToast = showToast('Manual close', 'info', 0);
    persistentToast?.querySelector<HTMLButtonElement>('.toast__close')?.click();
    expect(document.querySelectorAll('.toast')).toHaveLength(0);

    document.body.innerHTML = '';
    expect(showToast('No container')).toBeNull();
    vi.useRealTimers();
  });
});
