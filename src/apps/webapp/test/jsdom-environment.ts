import { builtinEnvironments, type Environment } from 'vitest/environments';

// Vitest 3 mixes Node's Fetch API with jsdom's abort APIs. Keep them in one realm.
// Upstream fix: https://github.com/vitest-dev/vitest/pull/8390
export default {
  name: 'jsdom-node-fetch',
  transformMode: 'web',
  async setup(global, options) {
    const fetchGlobals = Object.fromEntries(
      [
        'fetch',
        'Request',
        'Response',
        'Headers',
        'AbortController',
        'AbortSignal',
        'URL',
        'URLSearchParams',
      ].map((name) => [name, global[name]]),
    );
    const jsdomOptions = options.jsdom ?? {};
    let restoreDomListeners = () => {};
    const environment = await builtinEnvironments.jsdom.setup(global, {
      ...options,
      jsdom: {
        ...jsdomOptions,
        beforeParse(window: Window & typeof globalThis) {
          jsdomOptions.beforeParse?.(window);
          const DomAbortController = window.AbortController;
          const DomAbortSignal = window.AbortSignal;
          const eventTarget = window.EventTarget.prototype;
          const originalAddEventListener = eventTarget.addEventListener;

          // Patch before Vitest binds window methods onto the test globals.
          // DOM listeners need jsdom signals, so forward native cancellation to them.
          eventTarget.addEventListener = function (type, listener, options) {
            if (
              options &&
              typeof options === 'object' &&
              options.signal &&
              !DomAbortSignal.prototype.isPrototypeOf(options.signal)
            ) {
              const signal = options.signal;
              const controller = new DomAbortController();
              if (signal.aborted) {
                controller.abort(signal.reason);
              } else {
                signal.addEventListener('abort', () => controller.abort(signal.reason), {
                  once: true,
                });
              }
              options = { ...options, signal: controller.signal };
            }
            return originalAddEventListener.call(this, type, listener, options);
          };

          restoreDomListeners = () => {
            eventTarget.addEventListener = originalAddEventListener;
          };
          Object.assign(window, fetchGlobals);
        },
      },
    });

    return {
      async teardown(global) {
        restoreDomListeners();
        await environment.teardown(global);
      },
    };
  },
} satisfies Environment;
