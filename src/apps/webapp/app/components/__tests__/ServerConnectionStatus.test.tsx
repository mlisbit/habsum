import type { ReactNode } from 'react';
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BlipProvider, useBlip } from '@habsum/ui/contexts/blip';
import {
  getServerConnectionStatusSnapshot,
  setServerConnectionStatus,
} from '~/utils/server-connection-store';
import ServerConnectionStatus from '../ServerConnectionStatus';

beforeEach(() => {
  vi.useFakeTimers();
  setServerConnectionStatus('connected');
});

afterEach(() => {
  cleanup();
  setServerConnectionStatus('connected');
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('server connection pill', () => {
  it('stays out of the way and does not poll while connected', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<ServerConnectionStatus />, { wrapper: BlipProvider });

    await act(async () => vi.advanceTimersByTimeAsync(10_000));

    expect(screen.queryByRole('status')).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('polls health, shows recovery for one second, then leaves and stops polling', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);
    setServerConnectionStatus('disconnected');
    render(<ServerConnectionStatus />, { wrapper: BlipProvider });
    await act(async () => {});

    expect(screen.getByRole('status').textContent).toBe('Disconnected from server');
    expect(screen.getByRole('status').classList.contains('blip--orange')).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/health');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: 'no-store' });

    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ ok: true })));
    await act(async () => vi.advanceTimersByTimeAsync(3_000));

    expect(screen.getByRole('status').textContent).toBe('Connection restored');
    expect(getServerConnectionStatusSnapshot()).toBe('connected');
    expect(screen.getByRole('status').classList.contains('blip--green')).toBe(true);
    expect(screen.getByRole('status').querySelector('.blip__dot')).toBeTruthy();
    expect(screen.getByRole('status').querySelector('svg')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await act(async () => vi.advanceTimersByTimeAsync(999));
    expect(screen.getByRole('status').textContent).toBe('Connection restored');
    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(screen.queryByRole('status')).toBeNull();
    await act(async () => vi.advanceTimersByTimeAsync(10_000));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    [503, { ok: true }],
    [200, { ok: false }],
    [200, {}],
    [200, null],
  ])('keeps polling when health returns HTTP %s with %j', async (status, body) => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal('fetch', fetchMock);
    setServerConnectionStatus('disconnected');
    render(<ServerConnectionStatus />, { wrapper: BlipProvider });

    await act(async () => vi.advanceTimersByTimeAsync(6_000));

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('status').textContent).toBe('Disconnected from server');
  });

  it('avoids overlapping checks, times out stalled requests, and cancels on unmount', async () => {
    const signals: AbortSignal[] = [];
    const fetchMock = vi.fn(
      (_url: string, options: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          const signal = options.signal!;
          signals.push(signal);
          signal.addEventListener(
            'abort',
            () => reject(new DOMException('Aborted', 'AbortError')),
            { once: true },
          );
        }),
    );
    vi.stubGlobal('fetch', fetchMock);
    setServerConnectionStatus('disconnected');
    const { unmount } = render(<ServerConnectionStatus />, { wrapper: BlipProvider });

    await act(async () => vi.advanceTimersByTimeAsync(3_000));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTimeAsync(2_000));
    expect(signals[0].aborted).toBe(true);
    await act(async () => vi.advanceTimersByTimeAsync(1_000));
    expect(fetchMock).toHaveBeenCalledTimes(2);

    unmount();
    await act(async () => {});
    expect(signals[1].aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps a new disconnection visible if it occurs during the recovery notice', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal('fetch', fetchMock);
    setServerConnectionStatus('disconnected');
    render(<ServerConnectionStatus />, { wrapper: BlipProvider });
    await act(async () => {});
    expect(screen.getByRole('status').textContent).toBe('Connection restored');

    await act(async () => vi.advanceTimersByTimeAsync(500));
    fetchMock.mockImplementation(async () => new Response('Unavailable', { status: 503 }));
    await act(async () => setServerConnectionStatus('disconnected'));
    await act(async () => vi.advanceTimersByTimeAsync(500));

    expect(screen.getByRole('status').textContent).toBe('Disconnected from server');
    expect(getServerConnectionStatusSnapshot()).toBe('disconnected');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => vi.advanceTimersByTimeAsync(2_500));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('status').textContent).toBe('Disconnected from server');
  });

  it('completes the connection blip without replacing or closing another operation', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);
    function Wrapper({ children }: { children: ReactNode }) {
      return (
        <BlipProvider>
          {children}
          <ServerConnectionStatus />
        </BlipProvider>
      );
    }
    const { result } = renderHook(() => useBlip(), { wrapper: Wrapper });
    await act(async () => {
      result.current.show('saving', { text: 'Saving changes', color: 'orange' });
      setServerConnectionStatus('disconnected');
    });

    expect(screen.getAllByRole('status')).toHaveLength(2);
    expect(screen.getByText('Saving changes')).toBeTruthy();
    expect(screen.getByText('Disconnected from server')).toBeTruthy();

    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ ok: true })));
    await act(async () => vi.advanceTimersByTimeAsync(3_000));
    expect(screen.getAllByRole('status')).toHaveLength(2);
    expect(screen.getByText('Connection restored')).toBeTruthy();
    await act(async () => vi.advanceTimersByTimeAsync(1_000));

    expect(screen.getByRole('status').textContent).toBe('Saving changes');
    expect(getServerConnectionStatusSnapshot()).toBe('connected');
  });
});
