import { afterEach, describe, expect, it, vi } from 'vitest';
import { getApplication, getAuthMe } from './api.server';

afterEach(() => vi.unstubAllGlobals());

describe('server API failures', () => {
  it.each([
    ['application', () => getApplication()],
    ['authentication', () => getAuthMe(new Request('http://localhost/login'))],
  ])('turns a failed %s fetch into an HTTP 503 response', async (_name, request) => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));

    await expect(request()).rejects.toMatchObject({
      status: 503,
      statusText: 'Service Unavailable',
    });
  });

  it('preserves HTTP status codes returned by the API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Not found', { status: 404 })),
    );

    await expect(getApplication()).rejects.toMatchObject({ status: 404 });
  });

  it('preserves errors unrelated to the network', async () => {
    const error = new Error('Unexpected failure');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(error));

    await expect(getApplication()).rejects.toBe(error);
  });
});
