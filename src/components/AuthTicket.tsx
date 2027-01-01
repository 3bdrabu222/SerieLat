import { lazy, ReactNode, Suspense, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAsync } from '../lib/hooks';
import { formatDate, t } from '../lib/i18n';
import { backdropSet, image, tmdbList } from '../lib/tmdb';

const LightRays = lazy(() => import('./reactbits/LightRays'));

export const authLabel = 'mb-2 block text-sm font-medium text-gray-300';
export const authField = 'h-12 w-full rounded-md border border-white/15 bg-gray-950/70 px-4 text-white placeholder-gray-500 transition-colors hover:border-white/30 focus:border-red-400';
export const authSubmit = 'btn-primary w-full';
export const authLink = 'font-semibold text-red-400 hover:text-red-300 hover:underline';

/** The account pages are a cinema ticket: the form is its body, `stub` the part you keep. */
export function AuthTicket({ stub, children }: { stub: ReactNode; children: ReactNode }) {
  return (
    <div className="full-bleed under-header relative isolate flex min-h-[92vh] items-center justify-center overflow-hidden bg-gray-950 px-4 pb-16 pt-24 text-gray-100">
      <div className="absolute inset-0 -z-10">
        <Suspense fallback={null}><LightRays raysOrigin="top-center" raysColor="#ff8a70" lightSpread={0.8} rayLength={2.6} intensity={0.95} glow={0.5} atmosphere={0.25} haze={0.45} noiseAmount={0.08} mouseInfluence={0.2} maxDevicePixelRatio={1.5} /></Suspense>
      </div>
      <div className="grid w-full max-w-md lg:max-w-4xl lg:grid-cols-[1fr_19rem]">
        <div className="ticket-body order-2 flex flex-col justify-center rounded-b-xl bg-gray-800 p-6 sm:p-10 lg:order-1 lg:min-h-[35rem] lg:rounded-none lg:rounded-s-xl">{children}</div>
        <div className="ticket-stub relative order-1 h-36 overflow-hidden rounded-t-xl lg:order-2 lg:h-auto lg:rounded-none lg:rounded-e-xl">{stub}</div>
      </div>
    </div>
  );
}

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-8">
      <h1 className="font-display text-4xl leading-tight text-white sm:text-5xl">{title}</h1>
      {children && <div className="mt-2 text-gray-400">{children}</div>}
    </div>
  );
}

export function AuthError({ children }: { children: ReactNode }) {
  return <div role="alert" className="mb-6 rounded-md border border-red-500/60 bg-red-500/10 px-4 py-3 text-sm text-red-300">{children}</div>;
}

/** Password input that can show what was typed. */
export function PasswordField({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div>
      <label htmlFor={input.id} className={authLabel}>{label}</label>
      <div className="relative">
        <input {...input} type={shown ? 'text' : 'password'} dir="ltr" className={`${authField} !pr-12`} />
        <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? t('Hide password') : t('Show password')} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-md text-gray-400 hover:text-white">
          <Icon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

/** A still from something people are watching this week. */
export function FilmStub() {
  const { data } = useAsync(async () => {
    const films = (await tmdbList('/trending/movie/week', {}, 'movie')).filter(f => f.backdrop).slice(0, 8);
    return films[Math.floor(Math.random() * films.length)];
  }, []);
  return (
    <div className="absolute inset-0 bg-gray-700">
      {data && (
        <>
          <img src={image(data.backdrop, 'w1280')} srcSet={backdropSet(data.backdrop)} sizes="(min-width: 1024px) 64rem, 28rem" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-800 via-gray-800/40 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 lg:p-7">
            <p className="text-sm text-gray-300">{t('Trending This Week')}</p>
            <p className="line-clamp-2 font-display text-2xl leading-tight text-white lg:text-3xl">{data.title}</p>
          </div>
        </>
      )}
    </div>
  );
}

/** Bar widths come from the text, so every username prints its own code. */
function Barcode({ text }: { text: string }) {
  const bars = Array.from({ length: 34 }, (_, i) => 1 + ((text.charCodeAt(i % text.length) * (i + 7)) % 4));
  return <div aria-hidden="true" className="flex h-12 justify-between">{bars.map((w, i) => <span key={i} className="bg-gray-950" style={{ width: w }} />)}</div>;
}

/** The new member's own ticket, printed as they type. */
export function MemberStub({ name, username }: { name: string; username: string }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between bg-red-600 p-5 text-white lg:p-7">
      <div className="flex items-baseline justify-between gap-3 lg:block">
        <p className="font-display text-2xl leading-none lg:text-3xl">SerieLat</p>
        <p className="text-sm text-red-100 lg:mt-2">{t('Member ticket')}</p>
      </div>
      <div className="min-w-0">
        <p className={`line-clamp-1 break-words font-display text-3xl leading-tight lg:line-clamp-3 lg:text-5xl ${name ? '' : 'text-red-300'}`}>{name || t('Your name')}</p>
        <p className={`truncate lg:mt-1 lg:text-lg ${username ? '' : 'text-red-300'}`}><bdi dir="ltr">@{username || 'username'}</bdi></p>
      </div>
      <div className="hidden lg:block">
        <p className="mb-3 text-sm text-red-100">{formatDate(new Date().toISOString())}</p>
        <Barcode text={username || 'serielat'} />
      </div>
    </div>
  );
}
