import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createBrowserRouter, Outlet, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ModalProvider, useModal } from '@habsum/ui/contexts/modal';

function ModalHarness({ afterClose }: { afterClose: () => void }) {
  const { present, closeModalThen } = useModal();

  return (
    <button
      type="button"
      onClick={() => {
        present({
          content: (
            <button type="button" onClick={() => closeModalThen(afterClose)}>
              Edit widget
            </button>
          ),
        });
      }}
    >
      Open options
    </button>
  );
}

function BackdropModalHarness() {
  const { present } = useModal();

  return (
    <button
      type="button"
      onClick={() => {
        present({
          history: false,
          content: <p>Select this modal text</p>,
        });
      }}
    >
      Open backdrop test
    </button>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState({}, '', '/');
});

describe('ModalProvider', () => {
  it('runs a navigation action only after the modal history entry closes', () => {
    const afterClose = vi.fn();
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => undefined);

    render(
      <ModalProvider>
        <ModalHarness afterClose={afterClose} />
      </ModalProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open options' }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit widget' }));

    expect(back).toHaveBeenCalledOnce();
    expect(afterClose).not.toHaveBeenCalled();

    act(() => window.dispatchEvent(new PopStateEvent('popstate')));

    expect(afterClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: 'Edit widget' })).toBeNull();
  });

  it('only closes from a pointer interaction that starts on the backdrop', () => {
    render(
      <ModalProvider>
        <BackdropModalHarness />
      </ModalProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open backdrop test' }));
    const dialog = screen.getByRole('dialog');
    const backdrop = dialog.parentElement!;

    fireEvent.pointerDown(dialog);
    fireEvent.pointerUp(backdrop);
    fireEvent.click(backdrop);

    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.pointerDown(backdrop);
    fireEvent.pointerUp(backdrop);
    fireEvent.click(backdrop);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('allows browser history to navigate to a different page while a modal is open', async () => {
    window.history.replaceState({}, '', '/previous');
    window.history.pushState({}, '', '/current');
    const router = createBrowserRouter([
      { path: '/previous', element: <p>Previous page</p> },
      { path: '/current', element: <ModalHarness afterClose={vi.fn()} /> },
    ]);
    render(<RouterProvider router={router} />, { wrapper: ModalProvider });
    try {
      fireEvent.click(screen.getByRole('button', { name: 'Open options' }));
      expect(screen.getByRole('dialog')).toBeTruthy();

      window.history.go(-2);

      expect(await screen.findByText('Previous page')).toBeTruthy();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(router.state.location.pathname).toBe('/previous');
    } finally {
      router.dispose();
    }
  });

  it('navigates after closing a modal without reloading the page being left', async () => {
    window.history.replaceState({}, '', '/current');
    const rootLoader = vi.fn(async () => null);
    const pageLoader = vi.fn(async () => null);
    let router!: ReturnType<typeof createBrowserRouter>;
    router = createBrowserRouter([
      {
        path: '/',
        loader: rootLoader,
        element: <Outlet />,
        hydrateFallbackElement: <p>Loading</p>,
        children: [
          {
            path: 'current',
            loader: pageLoader,
            element: <ModalHarness afterClose={() => void router.navigate('/next')} />,
          },
          { path: 'next', element: <p>Next page</p> },
        ],
      },
    ]);
    render(<RouterProvider router={router} />, { wrapper: ModalProvider });
    try {
      fireEvent.click(await screen.findByRole('button', { name: 'Open options' }));
      fireEvent.click(screen.getByRole('button', { name: 'Edit widget' }));

      expect(await screen.findByText('Next page')).toBeTruthy();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(pageLoader).toHaveBeenCalledTimes(1);

      await act(async () => {
        await router.revalidate();
      });
      await waitFor(() => expect(rootLoader).toHaveBeenCalledTimes(2));
    } finally {
      router.dispose();
    }
  });
});
