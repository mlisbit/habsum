import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router';
import {
  getServerConnectionSnapshot,
  getServerConnectionStatusSnapshot,
  setServerConnectionFailed,
  setServerConnectionLocationKey,
  subscribeToServerConnection,
} from '~/utils/server-connection-store';
import AppErrorPage from './AppErrorPage';

const useConnectionLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export default function ServerConnectionBoundary({
  children,
  disabled = false,
  embedded = false,
  fallback,
  retryOnReconnect = false,
}: {
  children: ReactNode;
  disabled?: boolean;
  embedded?: boolean;
  fallback?: ReactNode;
  retryOnReconnect?: boolean;
}) {
  const { key } = useLocation();
  const [retryCount, setRetryCount] = useState(0);
  const failedLocationKey = useSyncExternalStore(
    subscribeToServerConnection,
    getServerConnectionSnapshot,
    () => null,
  );
  const connectionStatus = useSyncExternalStore(
    subscribeToServerConnection,
    getServerConnectionStatusSnapshot,
    () => 'connected' as const,
  );

  useConnectionLayoutEffect(() => {
    setServerConnectionLocationKey(key);
  }, [key]);

  useEffect(() => {
    if (
      !disabled &&
      retryOnReconnect &&
      failedLocationKey === key &&
      connectionStatus === 'connected'
    ) {
      setServerConnectionFailed(false);
      setRetryCount((count) => count + 1);
    }
  }, [connectionStatus, disabled, failedLocationKey, key, retryOnReconnect]);

  if (!disabled && failedLocationKey === key) {
    if (fallback !== undefined) return fallback;
    return (
      <AppErrorPage
        connectionFailed
        embedded={embedded}
        onRetry={
          embedded
            ? () => {
                setServerConnectionFailed(false);
                setRetryCount((count) => count + 1);
              }
            : undefined
        }
      />
    );
  }

  return <Fragment key={retryCount}>{children}</Fragment>;
}
