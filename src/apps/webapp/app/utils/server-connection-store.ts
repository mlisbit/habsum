let connectionFailed = false;
let locationKey = 'default';
type ServerConnectionStatus = 'connected' | 'disconnected';
let connectionStatus: ServerConnectionStatus = 'connected';
const listeners = new Set<() => void>();

export function getServerConnectionStatusSnapshot() {
  return connectionStatus;
}

export function setServerConnectionStatus(status: ServerConnectionStatus) {
  if (typeof window === 'undefined' || connectionStatus === status) return;
  connectionStatus = status;
  listeners.forEach((listener) => listener());
}

export function getServerConnectionSnapshot() {
  return connectionFailed ? locationKey : null;
}

export function getServerConnectionLocationKey() {
  return locationKey;
}

export function setServerConnectionLocationKey(nextLocationKey: string) {
  if (typeof window === 'undefined' || locationKey === nextLocationKey) return;
  locationKey = nextLocationKey;
  connectionFailed = false;
  listeners.forEach((listener) => listener());
}

export function subscribeToServerConnection(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

/** Ignore failures from requests started before the current navigation. */
export function setServerConnectionFailed(failed: boolean, requestLocationKey = locationKey) {
  if (
    typeof window === 'undefined' ||
    requestLocationKey !== locationKey ||
    connectionFailed === failed
  )
    return;
  connectionFailed = failed;
  listeners.forEach((listener) => listener());
}
