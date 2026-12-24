import type { PaginationResult } from '../types/index.ts';

/**
 * Reusable client-side pagination renderer and event binder (max 10 items per page).
 */

export function renderPaginationHtml<T>(
  paginationData: Pick<
    PaginationResult<T>,
    'currentPage' | 'totalPages' | 'totalItems' | 'startIndex' | 'endIndex'
  >,
  itemLabel = 'items',
): string {
  const {
    currentPage,
    totalPages,
    totalItems,
    startIndex,
    endIndex,
  } = paginationData;

  if (totalItems === 0) {
    return '';
  }

  const pageButtons: string[] = [];
  for (let page = 1; page <= totalPages; page += 1) {
    const activeClass = page === currentPage ? 'pagination__btn--active' : '';
    const ariaCurrent = page === currentPage ? 'aria-current="page"' : '';
    pageButtons.push(`
      <button
        type="button"
        class="pagination__btn ${activeClass}"
        data-page="${page}"
        ${ariaCurrent}
      >${page}</button>
    `);
  }

  return `
    <nav class="pagination" aria-label="Pagination navigation">
      <div class="pagination__info">
        Showing <strong>${startIndex}&ndash;${endIndex}</strong> of <strong>${totalItems}</strong> ${itemLabel}
        (Page ${currentPage} of ${totalPages})
      </div>
      <div class="pagination__controls">
        <button
          type="button"
          class="pagination__btn"
          data-page="1"
          ${currentPage <= 1 ? 'disabled' : ''}
          aria-label="First page"
        >&laquo;</button>
        <button
          type="button"
          class="pagination__btn"
          data-page="${currentPage - 1}"
          ${currentPage <= 1 ? 'disabled' : ''}
          aria-label="Previous page"
        >Prev</button>
        ${pageButtons.join('')}
        <button
          type="button"
          class="pagination__btn"
          data-page="${currentPage + 1}"
          ${currentPage >= totalPages ? 'disabled' : ''}
          aria-label="Next page"
        >Next</button>
        <button
          type="button"
          class="pagination__btn"
          data-page="${totalPages}"
          ${currentPage >= totalPages ? 'disabled' : ''}
          aria-label="Last page"
        >&raquo;</button>
      </div>
    </nav>
  `;
}

export function bindPaginationEvents(
  container: HTMLElement | null,
  onPageChange: (page: number) => void,
): void {
  if (!container || typeof onPageChange !== 'function') {
    return;
  }

  container.addEventListener('click', (event: MouseEvent) => {
    const target = event.target;
    const btn = target instanceof Element
      ? target.closest<HTMLButtonElement>('.pagination__btn[data-page]')
      : null;
    if (!btn || btn.disabled) {
      return;
    }
    const targetPage = Number(btn.getAttribute('data-page'));
    if (!Number.isNaN(targetPage) && targetPage >= 1) {
      onPageChange(targetPage);
    }
  });
}
