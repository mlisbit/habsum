import { describe, expect, it, vi } from 'vitest';

describe('Fetch and DOM cancellation in the test environment', () => {
  it('propagates cancellation to a Request', () => {
    const controller = new AbortController();
    const request = new Request('https://example.com', { signal: controller.signal });
    const reason = new Error('Cancelled');

    expect(request.signal.aborted).toBe(false);
    controller.abort(reason);
    expect(request.signal.aborted).toBe(true);
    expect(request.signal.reason).toBe(reason);
  });

  it('uses Fetch with an active signal without making a network request', async () => {
    const controller = new AbortController();
    const response = await fetch('data:text/plain,ready', { signal: controller.signal });

    expect(await response.text()).toBe('ready');
  });

  it('rejects Fetch with the reason from an already-aborted signal', async () => {
    const controller = new AbortController();
    const reason = new Error('Cancelled');
    controller.abort(reason);

    await expect(fetch('data:text/plain,ready', { signal: controller.signal })).rejects.toBe(
      reason,
    );
  });

  it('removes DOM event listeners when their signal is aborted', () => {
    const controller = new AbortController();
    const button = document.createElement('button');
    const onClick = vi.fn();
    button.addEventListener('click', onClick, { signal: controller.signal });

    button.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    controller.abort();
    button.click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not attach DOM event listeners to an already-aborted signal', () => {
    const controller = new AbortController();
    controller.abort();
    const button = document.createElement('button');
    const onClick = vi.fn();
    button.addEventListener('click', onClick, { signal: controller.signal });

    button.click();
    expect(onClick).not.toHaveBeenCalled();
  });

  it('removes window event listeners when their signal is aborted', () => {
    const controller = new AbortController();
    const onEvent = vi.fn();
    window.addEventListener('test-cancellation', onEvent, { signal: controller.signal });

    window.dispatchEvent(new Event('test-cancellation'));
    expect(onEvent).toHaveBeenCalledTimes(1);
    controller.abort();
    window.dispatchEvent(new Event('test-cancellation'));
    expect(onEvent).toHaveBeenCalledTimes(1);
  });
});
