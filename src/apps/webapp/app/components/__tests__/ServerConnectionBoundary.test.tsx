import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UI_THEME_STORAGE_KEY } from '@habsum/ui/theme';
import { downloadAdministratorDatabase, downloadUserDataCsv, getUserConfig } from '~/api.client';
import { setServerConnectionFailed } from '~/utils/server-connection-store';
import ServerConnectionBoundary from '../ServerConnectionBoundary';

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false })),
  );
});

afterEach(() => {
  cleanup();
  setServerConnectionFailed(false);
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.theme;
  window.localStorage.removeItem(UI_THEME_STORAGE_KEY);
});

function renderPage(
  path = '/users/demo/habits',
  request: () => Promise<unknown> = () => getUserConfig('demo'),
) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ServerConnectionBoundary>
        <p>Page content</p>
        <button onClick={() => void request().catch(() => {})}>Load data</button>
      </ServerConnectionBoundary>
    </MemoryRouter>,
  );
}

describe('global server connection handling', () => {
  it.each(['/login', '/users/demo/habits', '/users/demo/settings/account'])(
    'replaces %s when a browser fetch fails, even if the page catches the error',
    async (path) => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
      renderPage(path);
      expect(screen.getByText('Page content')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Load data' }));

      expect(await screen.findByRole('heading', { name: 'Unable to connect' })).toBeTruthy();
      expect(screen.queryByText('Page content')).toBeNull();
    },
  );

  it.each([500, 502, 503, 504])('handles HTTP %s failures from an API proxy', async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Unavailable', { status })),
    );
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Load data' }));

    expect(await screen.findByRole('heading', { name: 'Unable to connect' })).toBeTruthy();
  });

  it.each([
    ['database', () => downloadAdministratorDatabase()],
    ['habit data', () => downloadUserDataCsv('demo')],
  ])('also handles failed %s downloads', async (_name, request) => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    renderPage('/users/demo/settings/account', request);

    fireEvent.click(screen.getByRole('button', { name: 'Load data' }));

    expect(await screen.findByRole('heading', { name: 'Unable to connect' })).toBeTruthy();
  });

  it('handles failures that occur before the boundary mounts', () => {
    setServerConnectionFailed(true);
    renderPage();

    expect(screen.getByRole('heading', { name: 'Unable to connect' })).toBeTruthy();
  });

  it('applies the saved theme when authentication and the document theme have not loaded', () => {
    window.localStorage.setItem(UI_THEME_STORAGE_KEY, 'light');
    setServerConnectionFailed(true);
    renderPage();

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(UI_THEME_STORAGE_KEY)).toBe('light');
  });

  it('keeps the error visible if another request succeeds before the user retries', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        .mockResolvedValueOnce(new Response('{}')),
    );
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Load data' }));
    await screen.findByRole('heading', { name: 'Unable to connect' });

    await getUserConfig('demo');

    expect(screen.getByRole('heading', { name: 'Unable to connect' })).toBeTruthy();
  });

  it.each([401, 403, 404, 409, 422])('leaves HTTP %s errors to the page', async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Request rejected', { status })),
    );
    renderPage();

    await getUserConfig('demo').catch(() => {});

    expect(screen.getByText('Page content')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Unable to connect' })).toBeNull();
  });

  it('ignores canceled requests', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('Aborted', 'AbortError')));
    renderPage();

    await getUserConfig('demo').catch(() => {});

    expect(screen.getByText('Page content')).toBeTruthy();
  });
});
