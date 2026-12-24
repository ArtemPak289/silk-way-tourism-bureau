import { escapeHtml, showToast } from '../utils/dom.ts';
import type {
  ContactFormInput,
  Office,
  Store,
  ValidationResult,
} from '../types/index.ts';

/**
 * Contacts View — Bureau offices, interactive OpenStreetMap location map, and validated inquiry form.
 */

export function buildOpenStreetMapEmbedUrl(office: Pick<Office, 'bbox' | 'lat' | 'lng'>): string {
  const bbox = encodeURIComponent(office.bbox || '69.2696,41.3285,69.2996,41.3485');
  const marker = encodeURIComponent(`${office.lat},${office.lng}`);
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${marker}`;
}

export function validateContactForm(input: ContactFormInput = {}): ValidationResult {
  const errors: string[] = [];
  const name = String(input.name || '').trim();
  const email = String(input.email || '').trim();
  const message = String(input.message || '').trim();

  if (name.length < 2) {
    errors.push('Please enter your name.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('Please enter a valid email address.');
  }
  if (message.length < 10) {
    errors.push('Please enter a message of at least 10 characters.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export interface ContactsViewOptions {
  store: Store;
}

export function renderContactsView(container: HTMLElement, { store }: ContactsViewOptions): void {
  const state = store.getState();
  const offices = state.bureau?.offices || [];
  const activeOffice = offices.find((o) => o.id === state.selectedOfficeId) || offices[0];

  if (!activeOffice) {
    container.innerHTML = '<div class="empty-state"><h2 class="empty-state__title">Contact information unavailable</h2></div>';
    return;
  }

  const tabsHtml = offices
    .map((office) => `
      <button
        type="button"
        class="contacts-card__tab ${office.id === activeOffice.id ? 'contacts-card__tab--active' : ''}"
        data-office-id="${escapeHtml(office.id)}"
      >${escapeHtml(office.name)}</button>
    `)
    .join('');

  const mapUrl = buildOpenStreetMapEmbedUrl(activeOffice);
  const externalMapUrl = `https://www.openstreetmap.org/?mlat=${activeOffice.lat}&mlon=${activeOffice.lng}#map=15/${activeOffice.lat}/${activeOffice.lng}`;

  container.innerHTML = `
    <div class="page-section">
      <div class="page-section__header">
        <div>
          <h2 class="page-section__title">Contacts &amp; Bureau Location Map</h2>
          <p class="page-section__subtitle">Visit our flagship Tashkent bureau or regional Silk Road desks, or message our coordinators.</p>
        </div>
      </div>

      <div class="contacts-layout">
        <section class="contacts-card" aria-label="Bureau office addresses and inquiry form">
          <div class="contacts-card__tabs" id="office-tabs">${tabsHtml}</div>

          <address class="contacts-card__address">
            <h3 class="contacts-card__office-name">${escapeHtml(activeOffice.name)}</h3>
            <div><strong>Address:</strong> ${escapeHtml(activeOffice.address)}</div>
            <div><strong>Phone:</strong> <a href="tel:${escapeHtml(activeOffice.phone)}">${escapeHtml(activeOffice.phone)}</a></div>
            <div><strong>Email:</strong> <a href="mailto:${escapeHtml(activeOffice.email)}">${escapeHtml(activeOffice.email)}</a></div>
            <div><strong>Hours:</strong> ${escapeHtml(activeOffice.hours)}</div>
          </address>

          <form class="form-stack" id="contact-inquiry-form" novalidate>
            <h3>Send an Inquiry</h3>
            <div class="form-stack__row">
              <div class="form-stack__field">
                <label for="contact-name" class="form-stack__label">Your Name *</label>
                <input type="text" id="contact-name" name="name" class="form-stack__input" placeholder="Full name" required>
              </div>
              <div class="form-stack__field">
                <label for="contact-email" class="form-stack__label">Email Address *</label>
                <input type="email" id="contact-email" name="email" class="form-stack__input" placeholder="you@example.com" required>
              </div>
            </div>
            <div class="form-stack__field">
              <label for="contact-message" class="form-stack__label">Message *</label>
              <textarea
                id="contact-message"
                name="message"
                class="form-stack__textarea"
                placeholder="Ask about private group excursions, accessibility, or custom dates..."
                required
              ></textarea>
            </div>
            <p class="form-stack__error" id="contact-form-error" aria-live="polite"></p>
            <div class="form-stack__actions">
              <button type="submit" class="btn btn--primary">Send Message</button>
            </div>
          </form>
        </section>

        <section class="map-panel" aria-label="Interactive bureau location map">
          <div class="map-panel__header">
            <h3 class="map-panel__title">${escapeHtml(activeOffice.name)} &mdash; Location Map</h3>
            <span class="map-panel__coords">${activeOffice.lat.toFixed(4)}&deg; N, ${activeOffice.lng.toFixed(4)}&deg; E</span>
          </div>
          <iframe
            class="map-panel__frame"
            title="Map indicating ${escapeHtml(activeOffice.name)} location"
            src="${escapeHtml(mapUrl)}"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
          ></iframe>
          <div class="map-panel__footer">
            <span>Pinned marker shows our exact bureau entrance.</span>
            <a href="${escapeHtml(externalMapUrl)}" target="_blank" rel="noopener noreferrer">Open full OpenStreetMap &nearr;</a>
          </div>
        </section>
      </div>
    </div>
  `;

  const tabsEl = container.querySelector<HTMLElement>('#office-tabs');
  if (tabsEl) {
    tabsEl.addEventListener('click', (event: MouseEvent) => {
      const target = event.target;
      const tab = target instanceof Element ? target.closest<HTMLButtonElement>('[data-office-id]') : null;
      if (!tab) {
        return;
      }
      const officeId = tab.getAttribute('data-office-id');
      if (officeId) {
        store.setSelectedOffice(officeId);
      }
    });
  }

  const form = container.querySelector<HTMLFormElement>('#contact-inquiry-form');
  const errorEl = container.querySelector<HTMLElement>('#contact-form-error');
  if (form) {
    form.addEventListener('submit', (event: Event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const validation = validateContactForm({
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
        message: String(formData.get('message') ?? ''),
      });

      if (!validation.valid) {
        if (errorEl) {
          errorEl.textContent = validation.errors.join(' ');
        }
        return;
      }

      if (errorEl) {
        errorEl.textContent = '';
      }
      form.reset();
      showToast(`Thank you! Your message to ${activeOffice.name} has been received.`, 'success');
    });
  }
}
