import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  createBrowserRouter,
  createMemoryRouter,
  RouterProvider,
  type RouteObject,
} from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dayWithTimeFromString } from '@habsum/types/common/day';
import type { HabitsResponse } from '@habsum/types/api-responses/habits-get';
import { BlipProvider } from '@habsum/ui/contexts/blip';
import App, { ErrorBoundary, shouldRevalidate } from '~/root';
import ServerConnectionStatus from '~/components/ServerConnectionStatus';
import {
  setServerConnectionFailed,
  setServerConnectionLocationKey,
  setServerConnectionStatus,
} from '~/utils/server-connection-store';
import HabitsPage from './route';

vi.mock('~/components/Footer', () => ({ Footer: () => null }));

const habits: HabitsResponse = {
  user: 'demo',
  date: '2026-11-03',
  page: {
    heading: 'Your habits',
    subheader: '',
    showEmptyIntro: false,
    progress: { percent: null, caption: null, isComplete: false, ariaLabel: 'Day progress' },
  },
  habits: [
    {
      name: 'Squats',
      type: 'summation',
      details: { goal: null, total: 5, summationOptions: { manualInput: true, increments: [5] } },
    },
  ],
};

function renderHabits(browser = false) {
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
  const routes: RouteObject[] = [
    {
      id: 'root',
      path: '/',
      loader: rootLoader,
      shouldRevalidate,
      element: (
        <>
          <App />
          <ServerConnectionStatus />
        </>
      ),
      errorElement: <ErrorBoundary />,
      hydrateFallbackElement: <p>Loading</p>,
      children: [{ path: 'users/:user/habits', element: <HabitsPage /> }],
    },
  ];
  const router = browser
    ? createBrowserRouter(routes)
    : createMemoryRouter(routes, { initialEntries: ['/users/demo/habits'] });
  render(<RouterProvider router={router} />, { wrapper: BlipProvider });
  return { router, rootLoader };
}

beforeEach(() => {
  window.history.replaceState({}, '', '/users/demo/habits');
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
});

afterEach(() => {
  cleanup();
  setServerConnectionFailed(false);
  setServerConnectionStatus('connected');
  vi.unstubAllGlobals();
  window.history.replaceState({}, '', '/');
});

describe('habit edits while disconnected', () => {
  it.each(['network', 'proxy'] as const)(
    'keeps the habit on screen and shows a toast and pill for a %s failure',
    async (failure) => {
      let edits = 0;
      vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, options?: RequestInit) => {
          if (url.endsWith('/health')) return new Response('Unavailable', { status: 503 });
          if (options?.method === 'PATCH') {
            edits += 1;
            if (failure === 'network') throw new TypeError('Failed to fetch');
            return new Response('Bad Gateway', { status: 502 });
          }
          return new Response(JSON.stringify(habits));
        }),
      );
      const { router } = renderHabits();
      const addButton = await screen.findByRole('button', { name: 'Add 5 to Squats' });

      fireEvent.click(addButton);

      expect((await screen.findByRole('alert')).textContent).toContain(
        'Couldn’t save habit. Please try again.',
      );
      expect(screen.getByRole('status').textContent).toBe('Disconnected from server');
      expect(screen.getByRole('button', { name: 'Add 5 to Squats' })).toBe(addButton);
      expect(screen.queryByRole('heading', { name: 'Unable to connect' })).toBeNull();
      expect(router.state.location.pathname).toBe('/users/demo/habits');
      expect(edits).toBe(1);
      router.dispose();
    },
  );

  it('keeps the page and explains when the save succeeds but its follow-up refresh fails', async () => {
    let loads = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, options?: RequestInit) => {
        if (url.endsWith('/health')) return new Response('Unavailable', { status: 503 });
        if (options?.method === 'PATCH') {
          return new Response(
            JSON.stringify({
              user: 'demo',
              date: habits.date,
              habit: 'Squats',
              type: 'summation',
              details: { ...habits.habits[0].details, total: 10 },
            }),
          );
        }
        if (loads++ === 0) return new Response(JSON.stringify(habits));
        throw new TypeError('Failed to fetch');
      }),
    );
    const { router } = renderHabits();
    const addButton = await screen.findByRole('button', { name: 'Add 5 to Squats' });

    fireEvent.click(addButton);

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Habit saved, but we couldn’t refresh the page.',
    );
    expect(screen.getByRole('button', { name: 'Add 5 to Squats' })).toBe(addButton);
    expect(screen.getByRole('status').textContent).toBe('Disconnected from server');
    expect(screen.queryByRole('heading', { name: 'Unable to connect' })).toBeNull();
    router.dispose();
  });

  it.each(['close button', 'Cancel', 'Escape', 'backdrop', 'browser Back'])(
    'does not refetch the page when dismissing the add modal with %s while offline',
    async (dismissal) => {
      const fetchMock = vi.fn(async () => new Response(JSON.stringify(habits)));
      vi.stubGlobal('fetch', fetchMock);
      const { router, rootLoader } = renderHabits(true);
      try {
        const addButton = await screen.findByRole('button', { name: 'Add 5 to Squats' });
        expect(fetchMock).toHaveBeenCalledTimes(1);
        rootLoader.mockRejectedValue(new TypeError('Failed to fetch'));
        fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

        fireEvent.click(screen.getByRole('button', { name: 'Enter custom amount for Squats' }));
        expect(screen.getByRole('dialog')).toBeTruthy();
        expect(fetchMock).toHaveBeenCalledTimes(1);

        if (dismissal === 'close button' || dismissal === 'Cancel') {
          fireEvent.click(
            screen.getByRole('button', { name: dismissal === 'Cancel' ? 'Cancel' : 'Close' }),
          );
        } else if (dismissal === 'Escape') {
          fireEvent.keyDown(window, { key: 'Escape' });
        } else if (dismissal === 'backdrop') {
          const backdrop = screen.getByRole('dialog').parentElement!;
          fireEvent.pointerDown(backdrop);
          fireEvent.click(backdrop);
        } else {
          window.history.back();
        }

        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(rootLoader).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('button', { name: 'Add 5 to Squats' })).toBe(addButton);
        expect(screen.queryByRole('heading', { name: 'Unable to connect' })).toBeNull();
        expect(router.state.location.pathname).toBe('/users/demo/habits');
      } finally {
        router.dispose();
      }
    },
  );
});
