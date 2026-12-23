import { Link } from 'react-router-dom';
import { t } from '../lib/i18n';
import { useTitle } from '../lib/hooks';

export function NotFound() {
  useTitle(t('Page not found'));
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <h1 className="font-display text-5xl">{t('This scene was cut')}</h1>
      <p className="muted mt-3">{t("The page you're looking for doesn't exist.")}</p>
      <Link to="/" className="btn-primary mt-8">{t('Back to home')}</Link>
    </div>
  );
}
