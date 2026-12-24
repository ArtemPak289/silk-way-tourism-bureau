import type { ModalController, ModalOpenOptions } from '../types/index.ts';

/**
 * Reusable accessible modal component for tour details, registration, and gallery lightbox.
 */
export class AppModal implements ModalController {
  private readonly modalEl: HTMLElement | null;
  private readonly titleEl: HTMLElement | null;
  private readonly bodyEl: HTMLElement | null;
  private readonly closeBtn: HTMLButtonElement | null;
  private readonly handleKeyDown: (event: KeyboardEvent) => void;

  constructor(modalEl: HTMLElement | null) {
    this.modalEl = modalEl;
    this.titleEl = modalEl ? modalEl.querySelector<HTMLElement>('#modal-title') : null;
    this.bodyEl = modalEl ? modalEl.querySelector<HTMLElement>('#modal-body') : null;
    this.closeBtn = modalEl ? modalEl.querySelector<HTMLButtonElement>('#modal-close-btn') : null;
    this.handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        this.close();
      }
    };
    this.bindBaseEvents();
  }

  private bindBaseEvents(): void {
    if (!this.modalEl) {
      return;
    }

    this.modalEl.addEventListener('click', (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest('[data-modal-close="true"]')) {
        this.close();
      }
    });

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }
  }

  open({ title, contentHtml, onMount }: ModalOpenOptions): void {
    if (!this.modalEl || !this.bodyEl) {
      return;
    }

    if (this.titleEl) {
      this.titleEl.textContent = title || 'Details';
    }

    this.bodyEl.innerHTML = contentHtml || '';
    this.modalEl.hidden = false;
    document.addEventListener('keydown', this.handleKeyDown);

    if (typeof onMount === 'function') {
      onMount(this.bodyEl, this);
    }

    if (this.closeBtn) {
      this.closeBtn.focus();
    }
  }

  close(): void {
    if (!this.modalEl) {
      return;
    }
    this.modalEl.hidden = true;
    if (this.bodyEl) {
      this.bodyEl.innerHTML = '';
    }
    document.removeEventListener('keydown', this.handleKeyDown);
  }
}
