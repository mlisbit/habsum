import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiRequestError,
  createUser,
  getApplication,
  getApplicationUpdates,
  getUserConfig,
} from './api.client';
import { setServerConnectionFailed } from '~/utils/server-connection-store';

afterEach(() => {
  setServerConnectionFailed(false);
  vi.unstubAllGlobals();
});

describe('API GET request deduplication', () => {
  it('shares an in-flight request and allows a new request after it settles', async () => {
    let resolveFetch!: (response: Response) => void;
    const response = {
      ok: true,
      statusText: 'OK',
      text: async () => JSON.stringify({ serverTime: null }),
    } as Response;
    const inFlightFetch = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.fn(() => inFlightFetch);
    vi.stubGlobal('fetch', fetchMock);

    const first = getApplication();
    const second = getApplication();

    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(response);
    await Promise.all([first, second]);

    await getApplication();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('API errors', () => {
  it('preserves structured validation response bodies', async () => {
    const body = {
      request: { username: 'existing' },
      errors: { username: 'Username is already in use.' },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify(body), {
            status: 409,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );

    await expect(createUser({ username: 'existing' })).rejects.toMatchObject({
      status: 409,
      body,
    } satisfies Partial<ApiRequestError>);
  });
});

it('requests config revisions separately from the current config', async () => {
  const fetchMock = vi.fn(
    async (_url: string, _init?: RequestInit) =>
      new Response(JSON.stringify({ text: 'habits: {}', config: { habits: [] }, versions: [] }), {
        status: 200,
      }),
  );
  vi.stubGlobal('fetch', fetchMock);

  await Promise.all([getUserConfig('mac'), getUserConfig('mac', '2'), getUserConfig('mac', '3')]);

  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    expect.stringMatching(/\/users\/mac\/config$/),
    expect.stringMatching(/\/users\/mac\/config\?v=2$/),
    expect.stringMatching(/\/users\/mac\/config\?v=3$/),
  ]);
});

it('sends the installed web version to the updates endpoint', async () => {
  const data = [
    {
      updateText: 'update available v0.2.0',
      url: 'https://github.com/mlisbit/habsum/releases',
      style: 'info',
    },
  ];
  const fetchMock = vi.fn(
    async (_url: string, _init?: RequestInit) =>
      new Response(JSON.stringify(data), { status: 200 }),
  );
  vi.stubGlobal('fetch', fetchMock);
  expect(await getApplicationUpdates('0.1.36')).toEqual(data);
  expect(fetchMock.mock.calls[0][0]).toContain('/application/updates?webVersion=0.1.36');
});
