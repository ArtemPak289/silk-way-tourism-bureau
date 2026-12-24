import type { ToastType } from '../types/index.ts';

/**
 * Shared DOM, formatting, and notification utilities.
 */

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatPrice(price: number | string): string {
  const num = Number(price);
  if (Number.isNaN(num)) {
    return '$0';
  }
  return `$${num.toFixed(0)}`;
}

export function formatDate(isoDate: string): string {
  if (!isoDate || typeof isoDate !== 'string') {
    return 'Date TBD';
  }
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return isoDate;
  }
  const [year, month, day] = parts;
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function capitalize(value: unknown): string {
  const str = String(value ?? '').trim();
  if (!str) {
    return '';
  }
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function showToast(
  message: string,
  type: ToastType = 'info',
  durationMs = 3600,
): HTMLDivElement | null {
  const container = document.getElementById('toast-container');
  if (!container) {
    return null;
  }

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <span class="toast__message">${escapeHtml(message)}</span>
    <button type="button" class="toast__close" aria-label="Dismiss notification">&times;</button>
  `;

  const removeToast = (): void => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  };

  const closeBtn = toast.querySelector<HTMLButtonElement>('.toast__close');
  if (closeBtn) {
    closeBtn.addEventListener('click', removeToast);
  }

  container.appendChild(toast);

  if (durationMs > 0) {
    window.setTimeout(removeToast, durationMs);
  }

  return toast;
}
