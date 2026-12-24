import { describe, expect, test, vi } from 'vitest';
import {
  ApiError,
  fetchJson,
  loadAllAppData,
  loadBureauData,
  loadGalleryData,
  loadToursData,
} from '../src/services/api.ts';

describe('api service', () => {
  test('ApiError captures status, url, and cause metadata', () => {
    const cause = new Error('root');
    const err = new ApiError('Boom', { status: 500, url: '/api', cause });
    expect(err.name).toBe('ApiError');
    expect(err.status).toBe(500);
    expect(err.url).toBe('/api');
    expect(err.cause).toBe(cause);
  });

  test('fetchJson resolves parsed JSON on 200 OK', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({ ok: true }),
    });

    const result = await fetchJson<{ ok: boolean }>('/data/test.json', { fetchImpl });
    expect(result).toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  test('fetchJson retries on failure and throws ApiError on HTTP error', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
    });

    await expect(
      fetchJson('/data/missing.json', { fetchImpl, retries: 1 }),
    ).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      url: '/data/missing.json',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  test('fetchJson handles invalid JSON payloads', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockRejectedValue(new SyntaxError('Unexpected token')),
    });

    await expect(
      fetchJson('/data/bad.json', { fetchImpl, retries: 0 }),
    ).rejects.toThrow('Failed to parse JSON response from API.');
  });

  test('fetchJson handles network error, AbortError timeout, and missing fetch', async () => {
    const abortErr = new Error('aborted');
    abortErr.name = 'AbortError';
    const abortFetch = vi.fn((_url: RequestInfo | URL, init?: RequestInit) => (
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(abortErr));
      })
    ));

    await expect(
      fetchJson('/data/slow.json', { fetchImpl: abortFetch, retries: 0, timeoutMs: 15 }),
    ).rejects.toMatchObject({ status: 408 });

    const netFetch = vi.fn().mockRejectedValue(new Error('Offline'));
    await expect(
      fetchJson('/data/offline.json', { fetchImpl: netFetch, retries: 0 }),
    ).rejects.toThrow('Offline');

    await expect(
      fetchJson('/data/none.json', { fetchImpl: null }),
    ).rejects.toThrow('Fetch API is not available');
  });

  test('loadBureauData, loadToursData, loadGalleryData, and loadAllAppData fetch expected URLs', async () => {
    const fetchImpl = vi.fn((url: RequestInfo | URL) => {
      const target = String(url);
      if (target.endsWith('bureau.json')) {
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ name: 'Bureau' }) });
      }
      if (target.endsWith('tours.json')) {
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([{ id: 't1' }]) });
      }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([{ id: 'g1' }]) });
    }) as unknown as typeof globalThis.fetch;

    await expect(loadBureauData('./data', { fetchImpl })).resolves.toEqual({ name: 'Bureau' });
    await expect(loadToursData('./data', { fetchImpl })).resolves.toEqual([{ id: 't1' }]);
    await expect(loadGalleryData('./data', { fetchImpl })).resolves.toEqual([{ id: 'g1' }]);

    const all = await loadAllAppData('./data', { fetchImpl });
    expect(all).toEqual({
      bureau: { name: 'Bureau' },
      tours: [{ id: 't1' }],
      gallery: [{ id: 'g1' }],
    });

    const badFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve(null),
    });
    await expect(loadAllAppData('./data', { fetchImpl: badFetch })).rejects.toThrow(
      'Received incomplete data payload',
    );
  });
});
