import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Cake, Calendar, ChevronDown, Clapperboard, Clock, Compass, Film, Gamepad2, Heart, Home, Languages, LayoutList, ListFilter, LogOut, Mail, MapPin,
  Menu, Moon, Phone, Play, Search, Settings, Shield, Sparkles, Sun, Ticket, TrendingUp, Trophy, Tv, User, Users, X, LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isArabic, setLanguage, t } from '../lib/i18n';
import { cn } from '../lib/utils';
import { SearchDialog } from './SearchDialog';
import { useVisitCounter } from '../lib/visits';

const ChatBot = lazy(() => import('./ChatBot').then(m => ({ default: m.ChatBot })));

interface NavItem { to: string; label: string; icon: LucideIcon }

const primary: NavItem[] = [
  { to: '/discover/movies', label: t('Movies'), icon: Film },
  { to: '/discover/tv', label: t('TV Shows'), icon: Tv },
  { to: '/my-shows', label: t('My Shows'), icon: Clapperboard },
  { to: '/tonight', label: t('What to watch tonight?'), icon: Moon },
];

const explore: { label: string; items: NavItem[] }[] = [
  {
    label: t('Now'),
    items: [
      { to: '/trending', label: t('Trending This Week'), icon: TrendingUp },
      { to: '/top-box-office', label: t('Now in Cinema'), icon: Ticket },
      { to: '/whats-on-tv', label: t("What's on TV"), icon: Tv },
      { to: '/latest-trailers', label: t('Latest Trailers'), icon: Play },
      { to: '/release-calendar', label: t('Release Calendar'), icon: Calendar },
    ],
  },
  {
    label: t('Browse'),
    items: [
      { to: '/best-100', label: t('Best 100'), icon: Trophy },
      { to: '/lists', label: t('Ready-made lists'), icon: LayoutList },
      { to: '/genres', label: t('Genres'), icon: ListFilter },
      { to: '/years', label: t('Years'), icon: Calendar },
      { to: '/popular-people', label: t('People'), icon: Users },
      { to: '/born-today', label: t('Born Today'), icon: Cake },
    ],
  },
  {
    label: t('Play'),
    items: [
      { to: '/guess', label: t('Guess the Movie'), icon: Gamepad2 },
      { to: '/serielat-ai', label: t('SerieLat AI'), icon: Sparkles },
    ],
  },
];

const social = [
  { label: 'X', href: 'https://x.com/3bdurabu', path: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' },
  { label: 'Facebook', href: 'https://www.facebook.com/3bdurabu', path: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z' },
  { label: 'GitHub', href: 'https://github.com/3bdrabu222', path: 'M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/abdurabu-saleh-ba7a7531a', path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
];

/** Closes a popover on outside click, Escape and navigation. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', dark ? 'dark' : 'light');
}

function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="SerieLat">
      <span className="flex h-9 w-9 items-center justify-center rounded-md bg-red-600 text-white"><Tv className="h-5 w-5" /></span>
      <span className="font-display text-2xl leading-none pt-1">SerieLat</span>
    </Link>
  );
}

const menuRow = 'flex h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-medium text-gray-800 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-white/10';

function ExploreLinks({ className }: { className?: string }) {
  return (
    <div className={className}>
      {explore.map(group => (
        <div key={group.label}>
          <h3 className="muted px-3 pb-1 text-sm font-semibold">{group.label}</h3>
          {group.items.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className={menuRow}><Icon className="h-4 w-4 text-gray-500 dark:text-gray-400" />{label}</Link>
          ))}
        </div>
      ))}
    </div>
  );
}

function AccountLinks() {
  const { isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  if (!isAuthenticated) {
    return (
      <div className="flex gap-2 p-1">
        <Link to="/login" className="btn-ghost h-11 flex-1 px-3 text-sm">{t('Login')}</Link>
        <Link to="/register" className="btn-primary h-11 flex-1 px-3 text-sm">{t('Sign Up')}</Link>
      </div>
    );
  }
  return (
    <>
      <Link to="/favorites" className={menuRow}><Heart className="h-4 w-4" />{t('My Favorites')}</Link>
      <Link to="/watch-later" className={menuRow}><Clock className="h-4 w-4" />{t('Watch Later')}</Link>
      <Link to="/profile" className={menuRow}><User className="h-4 w-4" />{t('Profile')}</Link>
      <Link to="/settings" className={menuRow}><Settings className="h-4 w-4" />{t('Settings')}</Link>
      {isAdmin && <Link to="/admin" className={menuRow}><Shield className="h-4 w-4" />{t('Admin')}</Link>}
      <button className={menuRow} onClick={async () => { await logout(); navigate('/login'); }}><LogOut className="h-4 w-4" />{t('Logout')}</button>
    </>
  );
}

function PreferenceRows() {
  return (
    <>
      <button onClick={() => setLanguage(isArabic ? 'en' : 'ar')} className={menuRow} lang={isArabic ? 'en' : 'ar'}>
        <Languages className="h-4 w-4" />{isArabic ? 'English' : 'العربية'}
      </button>
      <button onClick={toggleTheme} className={menuRow}>
        <Sun className="hidden h-4 w-4 dark:block" /><Moon className="h-4 w-4 dark:hidden" />
        <span className="hidden dark:inline">{t('Light mode')}</span><span className="dark:hidden">{t('Dark mode')}</span>
      </button>
    </>
  );
}

export function Layout() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  useVisitCounter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const exploreMenu = usePopover();
  const accountMenu = usePopover();

  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest('input, textarea, select, [contenteditable]');
      if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // 100vw includes the scrollbar; full-bleed sections need the width without it.
  useEffect(() => {
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty('--page-w', `${root.clientWidth}px`));
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  // These pages open with artwork running under the header.
  const overArt = !scrolled && (pathname === '/' || /^\/((movie|series)\/\d+|login$|register$|forgot-password$|reset-password\/|alerts\/)/.test(pathname));
  const navLink = ({ isActive }: { isActive: boolean }) =>
    cn('flex h-10 items-center rounded-md px-3 text-[15px] font-medium transition-colors', isActive ? 'text-red-600 dark:text-red-400' : 'hover:bg-gray-500/20', isActive && overArt && 'text-red-400');
  const popover = 'absolute top-full mt-2 rounded-lg bg-white p-3 text-gray-900 shadow-2xl ring-1 ring-black/5 dark:bg-gray-800 dark:text-gray-100 dark:ring-white/10';

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip pb-16 lg:pb-0">
      <a href="#main" className="btn-primary fixed start-4 top-3 z-[60] -translate-y-20 focus:translate-y-0">{t('Skip to content')}</a>
      <header className={cn('sticky top-0 z-40 transition-colors duration-300', overArt ? 'text-white' : 'bg-gray-50 dark:bg-gray-900', pathname === '/tonight' && !scrolled && 'dark:bg-transparent', scrolled && 'shadow-[0_1px_0] shadow-gray-200 dark:shadow-gray-800')}>
        <div className="container mx-auto flex h-16 items-center gap-6 !px-4 sm:!px-6 lg:!px-8">
          <Logo />
          <nav aria-label={t('Main')} className="hidden items-center gap-1 lg:flex">
            {primary.map(({ to, label }) => <NavLink key={to} to={to} className={navLink}>{label}</NavLink>)}
            <div ref={exploreMenu.ref} className="relative">
              <button onClick={() => exploreMenu.setOpen(!exploreMenu.open)} aria-expanded={exploreMenu.open} className="flex h-10 items-center gap-1.5 rounded-md px-3 text-[15px] font-medium hover:bg-gray-500/20">
                {t('Explore')}<ChevronDown className={cn('h-4 w-4 transition-transform', exploreMenu.open && 'rotate-180')} />
              </button>
              {exploreMenu.open && <div className={cn(popover, 'start-0 w-[40rem]')}><ExploreLinks className="grid grid-cols-3 gap-2" /></div>}
            </div>
          </nav>

          <div className="ms-auto flex items-center gap-2">
            <button onClick={() => setSearchOpen(true)} className={cn('flex h-10 items-center gap-2 rounded-md px-3 text-sm transition-colors', overArt ? 'bg-white/15 hover:bg-white/25' : 'bg-gray-900/5 hover:bg-gray-900/10 dark:bg-white/10 dark:hover:bg-white/15')}>
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">{t('Search')}</span>
              <kbd className="hidden rounded border border-current px-1.5 text-xs opacity-60 xl:inline">/</kbd>
            </button>
            <div ref={accountMenu.ref} className="relative hidden lg:block">
              <button onClick={() => accountMenu.setOpen(!accountMenu.open)} aria-expanded={accountMenu.open} aria-label={t('Account')} className="flex h-10 min-w-10 items-center justify-center rounded-md bg-red-600 font-semibold text-white hover:bg-red-700">
                {user ? user.name.charAt(0).toUpperCase() : <User className="h-5 w-5" />}
              </button>
              {accountMenu.open && (
                <div className={cn(popover, 'end-0 w-64')}>
                  {user && <p className="truncate px-3 pb-2 font-semibold">{user.name}</p>}
                  <AccountLinks />
                  <div className="mt-2 border-t border-gray-200 pt-2 dark:border-gray-700"><PreferenceRows /></div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main id="main" className="container mx-auto flex-grow !px-4 pb-16 pt-6 sm:!px-6 lg:!px-8">
        <Suspense fallback={<div className="min-h-[70vh]" />}>
          <Outlet />
        </Suspense>
      </main>

      <Footer />

      {/* Phones and tablets: thumb-reach navigation */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 overflow-y-auto bg-gray-50 px-4 pb-24 pt-20 dark:bg-gray-900 lg:hidden">
          <ExploreLinks className="grid grid-cols-1 gap-x-4 gap-y-6 xs:grid-cols-2" />
          <div className="mt-6 border-t border-gray-200 pt-4 dark:border-gray-700"><AccountLinks /><PreferenceRows /></div>
        </div>
      )}
      <nav aria-label={t('Main')} className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-gray-800 dark:bg-gray-950 lg:hidden">
        {[
          { to: '/', label: t('Home'), icon: Home },
          { to: '/discover/movies', label: t('Discover'), icon: Compass },
          { to: '/tonight', label: t('Tonight'), icon: Moon },
          { to: '/my-shows', label: t('My Shows'), icon: Clapperboard },
        ].map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={() => setMenuOpen(false)} className={({ isActive }) => cn('flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium', isActive && !menuOpen ? 'text-red-600 dark:text-red-400' : 'muted')}>
            <Icon className="h-5 w-5" />{label}
          </NavLink>
        ))}
        <button onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} className={cn('flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium', menuOpen ? 'text-red-600 dark:text-red-400' : 'muted')}>
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}{t('More')}
        </button>
      </nav>

      {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}
      {pathname !== '/serielat-ai' && <Suspense fallback={null}><ChatBot /></Suspense>}
    </div>
  );
}

function Footer() {
  const { isAuthenticated } = useAuth();
  const link = 'inline-flex min-h-8 items-center gap-2 hover:text-red-600 dark:hover:text-red-400';
  const columns = [
    { title: t('Explore'), links: [['/best-100', t('Best 100')], ['/lists', t('Ready-made lists')], ['/genres', t('Genres')], ['/years', t('Years')], ['/popular-people', t('People')]] },
    {
      title: t('Account'),
      links: isAuthenticated
        ? [['/favorites', t('My Favorites')], ['/watch-later', t('Watch Later')], ['/profile', t('Profile')], ['/settings', t('Settings')]]
        : [['/login', t('Login')], ['/register', t('Sign Up')], ['/my-shows', t('My Shows')]],
    },
  ];
  return (
    <footer className="border-t border-gray-200 text-sm dark:border-gray-800">
      <div className="container mx-auto grid gap-10 !px-4 py-12 sm:grid-cols-2 sm:!px-6 lg:grid-cols-[2fr_1fr_1fr_1.3fr] lg:!px-8">
        <div className="space-y-4">
          <Logo />
          <p className="muted max-w-xs">{t('Find something worth watching, and where to watch it.')}</p>
          <div className="flex gap-2">
            {social.map(({ label, href, path }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="chip w-10 justify-center px-0">
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
              </a>
            ))}
          </div>
        </div>
        {columns.map(column => (
          <div key={column.title}>
            <h3 className="mb-2 font-semibold">{column.title}</h3>
            <ul className="muted">{column.links.map(([to, label]) => <li key={to}><Link to={to} className={link}>{label}</Link></li>)}</ul>
          </div>
        ))}
        <div>
          <h3 className="mb-2 font-semibold">{t('Contact')}</h3>
          <ul className="muted">
            <li><a href="mailto:alshrafi1999@gmail.com" className={link}><Mail className="h-4 w-4" />alshrafi1999@gmail.com</a></li>
            <li><a href="tel:+966552445377" className={link}><Phone className="h-4 w-4" /><span dir="ltr">+966 552 445 377</span></a></li>
            <li className="inline-flex min-h-8 items-center gap-2"><MapPin className="h-4 w-4" />{t('Riyadh, Saudi Arabia')}</li>
          </ul>
        </div>
      </div>
      <div className="container muted mx-auto flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-gray-200 !px-4 py-6 text-xs dark:border-gray-800 sm:!px-6 lg:!px-8">
        <p>© {new Date().getFullYear()} SerieLat. {t('All rights reserved to AUSH.')}</p>
        <p>{t('This product uses the TMDB API but is not endorsed or certified by TMDB.')}</p>
      </div>
    </footer>
  );
}
