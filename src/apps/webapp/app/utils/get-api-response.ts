import {
  getServerConnectionLocationKey,
  setServerConnectionFailed,
  setServerConnectionStatus,
} from './server-connection-store';

export type ApiConnectionOptions = {
  connectionFailure?: 'page' | 'notification' | 'ignore';
};

export default async function getApiResponse(
  input: string,
  init?: RequestInit,
  {
    connectionFailure = (init?.method ?? 'GET').toUpperCase() === 'GET' ? 'page' : 'notification',
  }: ApiConnectionOptions = {},
): Promise<Response> {
  const locationKey = getServerConnectionLocationKey();
  const reportFailure = () => {
    if (connectionFailure === 'ignore' || locationKey !== getServerConnectionLocationKey()) return;
    setServerConnectionStatus('disconnected');
    if (connectionFailure === 'page') setServerConnectionFailed(true, locationKey);
  };
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch (error) {
    if (error instanceof TypeError) reportFailure();
    throw error;
  }

  // Disconnected API proxies return HTTP errors instead of rejecting fetch.
  if (response.status >= 500) reportFailure();
  return response;
}
