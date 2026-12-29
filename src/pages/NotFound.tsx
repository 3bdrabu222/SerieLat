import { Link } from 'react-router-dom';
import { t } from '../lib/i18n';
import { useTitle } from '../lib/hooks';
import FuzzyText from '../components/reactbits/FuzzyText';
import Noise from '../components/reactbits/Noise';

export function NotFound() {
  useTitle(t('Page not found'));
  return (
    <div className="full-bleed under-header relative isolate flex min-h-[85vh] flex-col items-center justify-center overflow-hidden bg-gray-950 px-4 text-center text-white">
      {/* A lost signal: static, scanlines and a number that will not hold still. */}
      <Noise opacity={0.3} scanlines={0.25} flicker={0.3} dust={0.3} scratches={0.5} />
      <FuzzyText fontSize="clamp(7rem, 28vw, 16rem)" fontFamily="Lalezar" fontWeight={400} color="#f4452f" baseIntensity={0.18} hoverIntensity={0.5} colorSplit={1} glitchMode>404</FuzzyText>
      <h1 className="mt-6 font-display text-5xl">{t('This scene was cut')}</h1>
      <p className="mt-3 text-gray-300">{t("The page you're looking for doesn't exist.")}</p>
      <Link to="/" className="btn-primary relative z-[60] mt-8">{t('Back to home')}</Link>
    </div>
  );
}
