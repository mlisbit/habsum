import { useEffect, useRef, useSyncExternalStore } from 'react';
import { useBlip } from '@habsum/ui/contexts/blip';
import { getServerHealth } from '~/api.client';
import {
  getServerConnectionStatusSnapshot,
  setServerConnectionStatus,
  subscribeToServerConnection,
} from '~/utils/server-connection-store';

const HEALTH_CHECK_INTERVAL_MS = 3_000;
const HEALTH_CHECK_TIMEOUT_MS = 5_000;

export default function ServerConnectionStatus() {
  const blip = useBlip();
  const lastHealthCheckAt = useRef<number | null>(null);
  const status = useSyncExternalStore(
    subscribeToServerConnection,
    getServerConnectionStatusSnapshot,
    () => 'connected' as const,
  );

  useEffect(() => {
    if (status !== 'disconnected') return;
    let cancelled = false;
    let activeRequest: AbortController | null = null;
    let activeTimeout: number | null = null;

    const checkHealth = async () => {
      if (activeRequest) return;
      lastHealthCheckAt.current = Date.now();
      const controller = new AbortController();
      activeRequest = controller;
      const timeout = window.setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT_MS);
      activeTimeout = timeout;
      try {
        if ((await getServerHealth(controller.signal)) && !cancelled) {
          setServerConnectionStatus('connected');
        }
      } catch {
        // Keep the pill visible and retry while the API is unavailable.
      } finally {
        window.clearTimeout(timeout);
        activeTimeout = null;
        activeRequest = null;
      }
    };

    // Keep failed content retries within the health polling cadence.
    if (
      lastHealthCheckAt.current === null ||
      Date.now() - lastHealthCheckAt.current >= HEALTH_CHECK_INTERVAL_MS
    ) {
      void checkHealth();
    }
    const interval = window.setInterval(() => void checkHealth(), HEALTH_CHECK_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      if (activeTimeout !== null) window.clearTimeout(activeTimeout);
      activeRequest?.abort();
    };
  }, [status]);

  useEffect(() => {
    if (status === 'disconnected') {
      blip.show('connection', { text: 'Disconnected from server', color: 'orange' });
    } else {
      blip.success('connection', 'Connection restored');
    }
  }, [blip, status]);

  return null;
}
