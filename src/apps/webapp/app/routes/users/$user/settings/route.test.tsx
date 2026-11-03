import { useEffect, useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dayWithTimeFromString } from '@habsum/types/common/day';
import { BlipProvider } from '@habsum/ui/contexts/blip';
import { getUserConfig } from '~/api.client';
import App, { ErrorBoundary, shouldRevalidate } from '~/root';
import ServerConnectionStatus from '~/components/ServerConnectionStatus';
import {
  setServerConnectionFailed,
  setServerConnectionLocationKey,
  setServerConnectionStatus,
} from '~/utils/server-connection-store';
import UserSettingsLayout, { handle } from './route';

vi.mock('~/components/Footer', () => ({ Footer: () => <footer>Installed version</footer> }));

function SettingsSection({ name }: { name: string }) {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void getUserConfig('demo', name)
      .then(() => {
        if (!cancelled) setLoaded(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [name]);
  return <p>{loaded ? `${name} content` : `Loading ${name}`}</p>;
}

function renderSettings() {
  const rootLoader = vi.fn(async () => ({
    me: {
      username: 'demo',
      admin: false,
      displayName: null,
      email: null,
      theme: 'dark',
      createdAt: dayWithTimeFromString('2026-11-01 12:00:00'),
      entitlements: [],
      isOucSession: false,
    },
    application: { features: { accountSignup: false, forgotPassword: false } },
  }));
  const router = createMemoryRouter(
    [
      {
        id: 'root',
        path: '/',
        loader: rootLoader,
        shouldRevalidate,
        element: <App />,
        errorElement: <ErrorBoundary />,
        hydrateFallbackElement: <p>Loading application</p>,
        children: [
          {
            path: 'users/:user/settings',
            element: <UserSettingsLayout />,
            handle,
            children: ['Account', 'Security', 'Habits'].map((name) => ({
              path: name.toLowerCase(),
              element: <SettingsSection key={name} name={name} />,
            })),
          },
        ],
      },
    ],
    { initialEntries: ['/users/demo/settings/account'] },
  );
  render(
    <BlipProvider>
      <RouterProvider router={router} />
      <ServerConnectionStatus />
    </BlipProvider>,
  );
  return { router, rootLoader };
}

beforeEach(() => {
  setServerConnectionLocationKey('default');
  setServerConnectionFailed(false);
  setServerConnectionStatus('connected');
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response('{}')),
  );
});

afterEach(() => {
  cleanup();
  setServerConnectionLocationKey('default');
  setServerConnectionFailed(false);
  setServerConnectionStatus('connected');
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('settings connection errors', () => {
  it('shows a ghost page and connection pill while keeping the sidebar usable', async () => {
    const { router, rootLoader } = renderSettings();
    await screen.findByText('Account content');
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));

    fireEvent.click(screen.getByRole('link', { name: 'Security' }));

    expect(
      await within(screen.getByRole('main')).findByRole('status', { name: 'Loading settings' }),
    ).toBeTruthy();
    expect(screen.getByText('Disconnected from server')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Unable to connect' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Habsum home' })).toBeNull();
    expect(
      screen.getByRole('link', { name: 'Security' }).classList.contains('settings__link--active'),
    ).toBe(true);

    fireEvent.click(screen.getByRole('link', { name: 'Habits' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/users/demo/settings/habits'));
    expect(await screen.findByRole('status', { name: 'Loading settings' })).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Habits' }).classList.contains('settings__link--active'),
    ).toBe(true);

    vi.mocked(fetch).mockImplementation(async () => new Response('{}'));
    fireEvent.click(screen.getByRole('link', { name: 'Account' }));
    expect(await screen.findByText('Account content')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Unable to connect' })).toBeNull();
    expect(rootLoader).toHaveBeenCalledTimes(1);
    router.dispose();
  });

  it('automatically reloads the content pane when health polling confirms recovery', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const { router, rootLoader } = renderSettings();
    await screen.findByText('Account content');
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));
    fireEvent.click(screen.getByRole('link', { name: 'Security' }));
    await screen.findByRole('status', { name: 'Loading settings' });
    await waitFor(() => expect(fetch).toHaveBeenCalledWith('/api/health', expect.any(Object)));

    vi.mocked(fetch).mockImplementation(async () => new Response(JSON.stringify({ ok: true })));
    await act(async () => vi.advanceTimersByTimeAsync(3_000));

    expect(await screen.findByText('Security content')).toBeTruthy();
    expect(screen.queryByRole('status', { name: 'Loading settings' })).toBeNull();
    expect(screen.getByText('Connection restored')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Account' })).toBeTruthy();
    expect(router.state.location.pathname).toBe('/users/demo/settings/security');
    expect(rootLoader).toHaveBeenCalledTimes(1);
    router.dispose();
  });

  it('preserves the loaded shell when a settings navigation changes query parameters', async () => {
    const { router, rootLoader } = renderSettings();
    await screen.findByText('Account content');
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));

    await act(async () => {
      await router.navigate('/users/demo/settings/security?tab=sessions');
    });

    expect(await screen.findByRole('status', { name: 'Loading settings' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeTruthy();
    expect(rootLoader).toHaveBeenCalledTimes(1);
    router.dispose();
  });

  it('keeps the ghost visible if the content request still fails after a healthy check', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const { router, rootLoader } = renderSettings();
    await screen.findByText('Account content');
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));
    fireEvent.click(screen.getByRole('link', { name: 'Security' }));
    await screen.findByRole('status', { name: 'Loading settings' });

    vi.mocked(fetch).mockImplementation(async (url) =>
      String(url) === '/api/health'
        ? new Response(JSON.stringify({ ok: true }))
        : new Response('Unavailable', { status: 503 }),
    );
    const requestsBeforeRetry = vi.mocked(fetch).mock.calls.length;
    await act(async () => vi.advanceTimersByTimeAsync(3_000));

    expect(screen.getByRole('status', { name: 'Loading settings' })).toBeTruthy();
    expect(screen.getByText('Disconnected from server')).toBeTruthy();
    expect(fetch).toHaveBeenCalledTimes(requestsBeforeRetry + 2);
    expect(rootLoader).toHaveBeenCalledTimes(1);

    vi.mocked(fetch).mockImplementation(async () => new Response(JSON.stringify({ ok: true })));
    await act(async () => vi.advanceTimersByTimeAsync(3_000));
    expect(await screen.findByText('Security content')).toBeTruthy();
    router.dispose();
  });

  it('ignores a late failure from the page the user has already left', async () => {
    let rejectPreviousRequest!: (reason: Error) => void;
    vi.mocked(fetch).mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectPreviousRequest = reject;
        }),
    );
    const { router } = renderSettings();
    await screen.findByText('Loading Account');

    fireEvent.click(screen.getByRole('link', { name: 'Security' }));
    await screen.findByText('Security content');
    await act(async () => rejectPreviousRequest(new TypeError('Failed to fetch')));

    expect(screen.getByText('Security content')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Unable to connect' })).toBeNull();
    router.dispose();
  });
});
