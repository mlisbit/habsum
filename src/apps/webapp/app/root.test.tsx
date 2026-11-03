import { cleanup, render, screen } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary, loader } from './root';

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false })),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const paths = [
  '/',
  '/login',
  '/users/demo/habits',
  '/users/demo/habits/detail?filter=reading',
  '/users/demo/settings/account',
  '/users/demo/settings/habits',
];

describe('root error page', () => {
  it.each(paths)(
    'shows the connection error when refreshing %s without an API server',
    async (path) => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));
      const router = createMemoryRouter(
        [
          {
            path: '/',
            loader: (args) => loader(args as Parameters<typeof loader>[0]),
            element: <Outlet />,
            errorElement: <ErrorBoundary />,
            hydrateFallbackElement: <p>Loading</p>,
            children: [{ path: '*', element: <p>Page content</p> }],
          },
        ],
        { initialEntries: [path] },
      );
      render(<RouterProvider router={router} />);

      expect(await screen.findByRole('heading', { name: 'Unable to connect' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
      expect(screen.queryByText('Page content')).toBeNull();
      expect(screen.queryByText(/fetch failed|undici|Application Error/)).toBeNull();
      expect(`${router.state.location.pathname}${router.state.location.search}`).toBe(path);
      router.dispose();
    },
  );

  it('shows a friendly fallback for unrelated errors without exposing their details', async () => {
    const router = createMemoryRouter([
      {
        path: '/',
        loader: () => {
          throw new TypeError('Cannot read properties of undefined');
        },
        element: <p>Page content</p>,
        errorElement: <ErrorBoundary />,
        hydrateFallbackElement: <p>Loading</p>,
      },
    ]);
    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeTruthy();
    expect(screen.queryByText(/Cannot read properties/)).toBeNull();
    router.dispose();
  });
});
