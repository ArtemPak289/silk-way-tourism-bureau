import type {
  AppData,
  BureauData,
  FetchJsonOptions,
  GalleryItem,
  Tour,
} from '../types/index.ts';

/**
 * Centralized API client for loading all application data via asynchronous fetch calls.
 */

export interface ApiErrorMetadata {
  status?: number;
  url?: string;
  cause?: unknown;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly url: string;
  public override readonly cause: unknown;

  constructor(message: string, { status = 0, url = '', cause = null }: ApiErrorMetadata = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.url = url;
    this.cause = cause;
  }
}

export async function fetchJson<T>(url: string, options: FetchJsonOptions = {}): Promise<T> {
  const {
    timeoutMs = 8000,
    retries = 1,
    fetchImpl = globalThis.fetch,
  } = options;

  if (typeof fetchImpl !== 'function') {
    throw new ApiError('Fetch API is not available in this environment.', { url });
  }

  let lastError: ApiError | null = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timerId = controller
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

    try {
      const response = await fetchImpl(url, {
        headers: { Accept: 'application/json' },
        signal: controller ? controller.signal : undefined,
      });

      if (timerId !== null) {
        clearTimeout(timerId);
      }

      if (!response.ok) {
        throw new ApiError(
          `Request failed with status ${response.status} (${response.statusText || 'Error'})`,
          { status: response.status, url },
        );
      }

      try {
        return (await response.json()) as T;
      } catch (parseError) {
        throw new ApiError('Failed to parse JSON response from API.', {
          status: response.status,
          url,
          cause: parseError,
        });
      }
    } catch (error) {
      if (timerId !== null) {
        clearTimeout(timerId);
      }

      if (error instanceof ApiError) {
        lastError = error;
      } else if (error instanceof Error && error.name === 'AbortError') {
        lastError = new ApiError(`Request timed out after ${timeoutMs}ms.`, {
          status: 408,
          url,
          cause: error,
        });
      } else {
        const message = error instanceof Error && error.message
          ? error.message
          : 'Network error while fetching data.';
        lastError = new ApiError(message, { status: 0, url, cause: error });
      }

      if (attempt === retries) {
        throw lastError;
      }
    }
  }

  throw lastError ?? new ApiError('Unknown request failure.', { url });
}

export function loadBureauData(basePath = './data', options: FetchJsonOptions = {}): Promise<BureauData> {
  return fetchJson<BureauData>(`${basePath}/bureau.json`, options);
}

export function loadToursData(basePath = './data', options: FetchJsonOptions = {}): Promise<Tour[]> {
  return fetchJson<Tour[]>(`${basePath}/tours.json`, options);
}

export function loadGalleryData(basePath = './data', options: FetchJsonOptions = {}): Promise<GalleryItem[]> {
  return fetchJson<GalleryItem[]>(`${basePath}/gallery.json`, options);
}

export async function loadAllAppData(basePath = './data', options: FetchJsonOptions = {}): Promise<AppData> {
  const [bureau, tours, gallery] = await Promise.all([
    loadBureauData(basePath, options),
    loadToursData(basePath, options),
    loadGalleryData(basePath, options),
  ]);

  if (!bureau || !Array.isArray(tours) || !Array.isArray(gallery)) {
    throw new ApiError('Received incomplete data payload from application API.', {
      url: basePath,
    });
  }

  return { bureau, tours, gallery };
}
