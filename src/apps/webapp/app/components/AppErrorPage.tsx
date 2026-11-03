import { useEffect } from 'react';
import { Button } from '@habsum/ui/components/Button';
import { applyUiTheme, UI_THEME_STORAGE_KEY } from '@habsum/ui/theme';
import { HomeLink } from './HomeLink';

export default function AppErrorPage({
  connectionFailed = false,
  embedded = false,
  onRetry = () => window.location.reload(),
}: {
  connectionFailed?: boolean;
  embedded?: boolean;
  onRetry?: () => void;
}) {
  useEffect(() => {
    if (document.documentElement.dataset.theme) return;
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(UI_THEME_STORAGE_KEY);
    } catch {
      // The error page must also work when browser storage is unavailable.
    }
    applyUiTheme(stored === 'light' || stored === 'dark' ? stored : null);
  }, []);

  const Content = embedded ? 'div' : 'main';

  return (
    <div className={embedded ? 'app-error-page app-error-page--embedded' : 'app-error-page'}>
      {embedded ? null : <HomeLink />}
      <Content className="app-error-page__main">
        <div className="app-error-page__content">
          <h1 className="text-h-xl">
            {connectionFailed ? 'Unable to connect' : 'Something went wrong'}
          </h1>
          <p className="text-b-m text-light">
            {connectionFailed
              ? 'We couldn’t reach the server. Please try again in a moment.'
              : 'We couldn’t load this page. Please try again.'}
          </p>
          <Button type="primary" text="Try again" onClick={onRetry} />
        </div>
      </Content>
    </div>
  );
}
