'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import { SLOTS, type Slot } from '@/data/normalize';
import type { Key } from '@/i18n/en';
import { useT } from '@/i18n/useT';
import { Link, ROUTES, usePathname } from '@/lib/nav';
import { useRuns } from '@/state/RunsProvider';
import { Icon, type IconName } from './Icon';

interface NavItem {
  href: string;
  key: Key;
  title: Key;
  icon: IconName;
}

interface NavGroup {
  label: Key;
  items: NavItem[];
}

const SIMULATION: NavItem = {
  href: ROUTES.simulation,
  key: 'nav.simulation',
  title: 'page.simulation.title',
  icon: 'load',
};
const DATASET: NavItem = {
  href: ROUTES.dataset,
  key: 'nav.dataset',
  title: 'page.benchmark.title',
  icon: 'benchmark',
};
const GROUPS: NavGroup[] = [
  {
    label: 'nav.group.algorithms',
    items: [
      { href: ROUTES.algorithms, key: 'nav.overview', title: 'page.algorithms.title', icon: 'algorithms' },
      { href: ROUTES.algorithm, key: 'nav.details', title: 'page.algorithm.title', icon: 'algorithm' },
    ],
  },
  {
    label: 'nav.group.instances',
    items: [
      { href: ROUTES.instances, key: 'nav.overview', title: 'page.instances.title', icon: 'instances' },
      { href: ROUTES.instance, key: 'nav.details', title: 'page.instance.title', icon: 'instance' },
    ],
  },
  {
    label: 'nav.group.compare',
    items: [
      { href: ROUTES.compareAlgorithms, key: 'nav.algorithms', title: 'page.qubo.title', icon: 'qubo' },
      {
        href: ROUTES.compareEnvironments,
        key: 'nav.environments',
        title: 'page.compare.title',
        icon: 'compare',
      },
    ],
  },
];
const DOCS: NavItem = { href: ROUTES.docs, key: 'nav.docs', title: 'page.docs.title', icon: 'docs' };
const SETTINGS: NavItem = {
  href: ROUTES.settings,
  key: 'nav.settings',
  title: 'page.settings.title',
  icon: 'settings',
};

const SLOT_LABEL: Record<Slot, string> = { matlab: 'MATLAB', python: 'Python' };

const clean = (path: string): string => (path.length > 1 ? path.replace(/\/+$/, '') : path);

// No display class here: each button sets its own, so `hidden` never competes with `inline-flex`.
const iconButton =
  'size-10 shrink-0 items-center justify-center rounded-md text-sidebar-foreground hover:bg-sidebar-accent';

/**
 * X-1: application shell. Collapsible side menu (a drawer below the md breakpoint), sticky top bar with
 * the page title and the active run, which is always named.
 */
export function Shell({ children }: { children: ReactNode }) {
  const { t, f } = useT();
  const { runs, active, activeSlot, setActive } = useRuns();
  const auth = useAuth();
  const top = [SIMULATION, DATASET];
  const path = clean(usePathname() ?? '/');
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  // With sign-in configured, the dashboard is for signed-in users only; the landing page is open to all.
  const blocked = auth.enabled && !auth.user && path !== ROUTES.home;

  useEffect(() => {
    if (blocked && auth.ready) router.replace(ROUTES.home);
  }, [blocked, auth.ready, router]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const current = [...top, ...GROUPS.flatMap((g) => g.items), DOCS, SETTINGS].find(
    (item) => item.href === path,
  );

  // The landing page has its own header and footer.
  if (path === ROUTES.home) return <>{children}</>;
  if (blocked)
    return (
      <p className="text-muted-foreground py-24 text-center text-sm" aria-live="polite">
        {t('common.loading')}
      </p>
    );

  const navLink = (item: NavItem) => {
    const isCurrent = item === current;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={isCurrent ? 'page' : undefined}
        title={collapsed ? t(item.key) : undefined}
        onClick={() => setOpen(false)}
        className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm whitespace-nowrap md:min-h-10 ${collapsed ? 'md:justify-center md:px-0' : ''} ${
          isCurrent
            ? 'bg-sidebar-accent text-sidebar-foreground font-semibold'
            : 'text-sidebar-foreground hover:bg-sidebar-accent [&>svg]:text-muted-foreground font-medium'
        }`}
      >
        <Icon name={item.icon} />
        <span className={collapsed ? 'md:sr-only' : ''}>{t(item.key)}</span>
      </Link>
    );
  };

  return (
    <div className="flex min-h-screen">
      <aside
        aria-label={t('menu.label')}
        className={`dark border-sidebar-border bg-sidebar fixed inset-y-0 left-0 z-40 flex w-72 flex-col gap-2 overflow-y-auto border-r p-3 transition-[transform,width] duration-150 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? 'translate-x-0 shadow-lg' : '-translate-x-full'
        } ${collapsed ? 'md:w-16' : 'md:w-68'}`}
      >
        <div
          className={`flex min-h-11 items-center justify-between gap-2 pl-2 ${collapsed ? 'md:justify-center md:pl-0' : ''}`}
        >
          <Link
            href={ROUTES.simulation}
            onClick={() => setOpen(false)}
            className={`text-sidebar-foreground text-xl font-semibold tracking-tight whitespace-nowrap ${collapsed ? 'md:hidden' : ''}`}
          >
            {t('app.title')}
          </Link>
          <button
            type="button"
            className={`${iconButton} hidden md:inline-flex`}
            aria-expanded={!collapsed}
            aria-label={collapsed ? t('menu.expand') : t('menu.collapse')}
            title={collapsed ? t('menu.expand') : t('menu.collapse')}
            onClick={() => setCollapsed((v) => !v)}
          >
            <Icon name="panel" />
          </button>
          <button
            type="button"
            className={`${iconButton} inline-flex md:hidden`}
            aria-label={t('menu.close')}
            onClick={() => setOpen(false)}
          >
            <Icon name="close" />
          </button>
        </div>
        <nav aria-label={t('nav.label')} className="flex flex-col gap-0.5">
          {top.map(navLink)}
          {GROUPS.map((g) => (
            <div key={g.label} className="mt-2 flex flex-col gap-0.5">
              <p
                className={`text-muted-foreground px-3 py-1 text-xs font-medium ${collapsed ? 'md:sr-only' : ''}`}
              >
                {t(g.label)}
              </p>
              {g.items.map(navLink)}
            </div>
          ))}
        </nav>
        <nav
          aria-label={t('nav.settings')}
          className="border-sidebar-border mt-auto flex flex-col gap-0.5 border-t pt-2"
        >
          {navLink(DOCS)}
          {navLink(SETTINGS)}
        </nav>
      </aside>
      {open && (
        <div
          aria-hidden="true"
          className="bg-foreground/50 fixed inset-0 z-30 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-border bg-background sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2 md:px-6 md:py-3">
          <button
            type="button"
            className={`${iconButton} inline-flex md:hidden`}
            aria-label={t('menu.open')}
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Icon name="menu" size={20} />
          </button>
          <h1 className="text-foreground min-w-0 flex-1 text-xl font-semibold tracking-tight md:text-2xl">
            {t(current?.title ?? 'app.title')}
          </h1>
          <div className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 md:w-auto md:justify-start">
            <span className="text-muted-foreground text-sm" aria-live="polite">
              {active ? (
                <>
                  {t('switch.active')}:{' '}
                  <strong className="text-foreground font-semibold">{active.run.project}</strong> ·{' '}
                  {f.date(active.run.created)}
                </>
              ) : (
                t('switch.none')
              )}
            </span>
            <div
              role="group"
              aria-label={t('switch.label')}
              className="border-input flex gap-0.5 rounded-md border p-0.5"
            >
              {SLOTS.map((slot) => {
                const loaded = Boolean(runs[slot]);
                const isActive = activeSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={!loaded}
                    aria-pressed={isActive}
                    title={loaded ? runs[slot]?.fileName : t('switch.missing')}
                    onClick={() => setActive(slot)}
                    className={`h-8 rounded-sm px-3 text-sm ${isActive ? 'bg-accent text-foreground font-semibold' : loaded ? 'text-foreground hover:bg-accent font-medium' : 'text-muted-foreground cursor-not-allowed font-medium'}`}
                  >
                    {SLOT_LABEL[slot]}
                  </button>
                );
              })}
            </div>
            {auth.enabled && auth.ready && (
              <button
                type="button"
                onClick={auth.user ? auth.signOut : () => auth.signIn()}
                title={
                  auth.user
                    ? t('auth.signedIn', { name: String(auth.user.profile.email ?? auth.user.profile.sub) })
                    : undefined
                }
                className="border-border bg-background text-foreground hover:bg-accent inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm font-medium"
              >
                <Icon name="user" />
                {auth.user ? t('auth.signOut') : t('auth.signIn')}
              </button>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-screen-xl px-4 pt-6 pb-12 md:px-6 md:pt-8 md:pb-16">
          {children}
        </main>
      </div>
    </div>
  );
}
