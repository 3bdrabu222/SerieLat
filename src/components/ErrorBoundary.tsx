import { Component, ReactNode } from 'react';
import { t } from '../lib/i18n';

/** Shows a way out instead of a blank page when something in the app breaks. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="font-display text-4xl">{t('Something went wrong')}</h1>
        <p className="text-gray-400">{t('Reload the page to continue.')}</p>
        <button onClick={() => window.location.reload()} className="rounded-md bg-red-600 px-6 py-3 font-semibold text-white hover:bg-red-700">
          {t('Reload')}
        </button>
      </div>
    );
  }
}
