import { StrictMode, type ReactNode } from 'react';
import { act, cleanup, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BlipProvider, useBlip } from '@habsum/ui/contexts/blip';
import { ToastProvider, useToast } from '@habsum/ui/contexts/toast';

function Providers({ children }: { children: ReactNode }) {
  return (
    <StrictMode>
      <BlipProvider>
        <ToastProvider>{children}</ToastProvider>
      </BlipProvider>
    </StrictMode>
  );
}

function renderNotifications() {
  return renderHook(() => ({ blip: useBlip(), toast: useToast() }), { wrapper: Providers });
}

beforeEach(() => vi.useFakeTimers());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('keyed blip notifications', () => {
  it('keeps blips visible until completed and stacks new keys at the top', () => {
    const { result } = renderNotifications();
    expect(screen.queryByRole('status')).toBeNull();
    act(() => {
      result.current.blip.show('connection', { text: 'Offline', color: 'orange' });
      result.current.blip.show('saving', { text: 'Saving', color: 'green' });
    });

    act(() => vi.advanceTimersByTime(60_000));

    expect(screen.getAllByRole('status').map((element) => element.textContent)).toEqual([
      'Saving',
      'Offline',
    ]);
    expect(screen.getByText('Offline').classList.contains('blip--orange')).toBe(true);
    expect(screen.getByText('Saving').classList.contains('blip--green')).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('updates an existing key in place without duplicating it or moving other blips', () => {
    const { result } = renderNotifications();
    act(() => {
      result.current.blip.show('connection', { text: 'Offline', color: 'orange' });
      result.current.blip.show('saving', { text: 'Saving', color: 'orange' });
      result.current.blip.show('connection', { text: 'Trying again', color: 'green' });
    });

    expect(screen.getAllByRole('status').map((element) => element.textContent)).toEqual([
      'Saving',
      'Trying again',
    ]);
    expect(screen.getByText('Trying again').classList.contains('blip--green')).toBe(true);
    expect(screen.queryByText('Offline')).toBeNull();
  });

  it.each([undefined, ''])(
    'closes only the specified key without a completion message (%j)',
    (text) => {
      const { result } = renderNotifications();
      act(() => {
        result.current.blip.show('connection', { text: 'Offline', color: 'orange' });
        result.current.blip.show('saving', { text: 'Saving', color: 'orange' });
        result.current.blip.success('connection', text);
      });

      expect(screen.getAllByRole('status').map((element) => element.textContent)).toEqual([
        'Saving',
      ]);
      expect(screen.getByText('Offline').getAttribute('aria-hidden')).toBe('true');

      act(() => vi.advanceTimersByTime(180));
      expect(screen.queryByText('Offline')).toBeNull();
      expect(screen.getByRole('status').textContent).toBe('Saving');
    },
  );

  it('shows a green completion message for one second before dismissing', () => {
    const { result } = renderNotifications();
    act(() => {
      result.current.blip.show('connection', { text: 'Offline', color: 'orange' });
      result.current.blip.success('connection', 'Connection restored');
    });

    expect(screen.getByRole('status').textContent).toBe('Connection restored');
    expect(screen.getByRole('status').classList.contains('blip--green')).toBe(true);
    expect(screen.getByRole('status').querySelector('.blip__dot')).toBeTruthy();
    expect(screen.getByRole('status').querySelector('svg')).toBeNull();
    act(() => vi.advanceTimersByTime(999));
    expect(screen.getByRole('status').textContent).toBe('Connection restored');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('status')).toBeNull();

    act(() => vi.advanceTimersByTime(180));
    expect(screen.queryByText('Connection restored')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('times completion messages independently for different keys', () => {
    const { result } = renderNotifications();
    act(() => {
      result.current.blip.show('connection', { text: 'Offline', color: 'orange' });
      result.current.blip.show('saving', { text: 'Saving', color: 'orange' });
      result.current.blip.success('connection', 'Connected');
    });
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.blip.success('saving', 'Saved'));
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getAllByRole('status').map((element) => element.textContent)).toEqual(['Saved']);

    act(() => vi.advanceTimersByTime(500));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('cancels an old completion timer when the same key is shown again', () => {
    const { result } = renderNotifications();
    act(() => {
      result.current.blip.show('connection', { text: 'Offline', color: 'orange' });
      result.current.blip.success('connection', 'Connected');
    });
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.blip.show('connection', { text: 'Offline again', color: 'orange' }));
    act(() => vi.advanceTimersByTime(10_000));

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toBe('Offline again');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('can reopen a closing key without an old exit timer removing it', () => {
    const { result } = renderNotifications();
    act(() => result.current.blip.show('saving', { text: 'Saving', color: 'orange' }));
    act(() => result.current.blip.success('saving'));
    act(() => vi.advanceTimersByTime(90));
    act(() => result.current.blip.show('saving', { text: 'Saving again', color: 'orange' }));
    act(() => vi.advanceTimersByTime(10_000));

    expect(screen.getByRole('status').textContent).toBe('Saving again');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('restarts the one-second notice when the completion message is updated', () => {
    const { result } = renderNotifications();
    act(() => {
      result.current.blip.show('saving', { text: 'Saving', color: 'orange' });
      result.current.blip.success('saving', 'Saved');
    });
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.blip.success('saving', 'All changes saved'));
    act(() => vi.advanceTimersByTime(999));
    expect(screen.getByRole('status').textContent).toBe('All changes saved');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('ignores completion calls for keys that are absent or already closing', () => {
    const { result } = renderNotifications();
    act(() => result.current.blip.success('missing', 'Done'));
    expect(screen.queryByRole('status')).toBeNull();
    act(() => result.current.blip.show('saving', { text: 'Saving', color: 'orange' }));
    act(() => result.current.blip.success('saving'));
    act(() => result.current.blip.success('saving', 'Late completion'));
    expect(screen.queryByRole('status')).toBeNull();
    act(() => vi.advanceTimersByTime(180));
    expect(screen.queryByText('Late completion')).toBeNull();
  });

  it('keeps toasts independent from the blip stack', () => {
    const { result } = renderNotifications();
    act(() => {
      result.current.blip.show('connection', { text: 'Offline', color: 'orange' });
      result.current.toast.showToast({ message: 'Save failed', type: 'error' });
    });
    expect(screen.getByRole('alert').textContent).toContain('Save failed');
    expect(screen.getByRole('status').textContent).toBe('Offline');
    act(() => result.current.blip.success('connection'));
    expect(screen.getByRole('alert').textContent).toContain('Save failed');
  });

  it('cleans up every completion and exit timer when its provider unmounts', () => {
    const { result, unmount } = renderNotifications();
    act(() => {
      result.current.blip.show('connection', { text: 'Offline', color: 'orange' });
      result.current.blip.show('saving', { text: 'Saving', color: 'orange' });
      result.current.blip.success('connection', 'Connected');
      result.current.blip.success('saving');
    });
    expect(vi.getTimerCount()).toBe(2);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
