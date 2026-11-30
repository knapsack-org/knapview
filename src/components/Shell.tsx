import { useEffect, useState, type ReactNode, type SyntheticEvent } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import type { Key } from '@/i18n/en';
import { useT } from '@/i18n/useT';
import { dashboardHome, navBlock } from '@/lib/access';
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

const GROUPS: NavGroup[] = [
  {
    label: 'nav.group.dataset',
    items: [
      { href: ROUTES.create, key: 'nav.create', title: 'page.create.title', icon: 'run' },
      { href: ROUTES.select, key: 'nav.select', title: 'page.select.title', icon: 'load' },
      { href: ROUTES.active, key: 'nav.active', title: 'page.active.title', icon: 'benchmark' },
    ],
  },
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
      {
        href: ROUTES.correlation,
        key: 'nav.correlation',
        title: 'page.correlation.title',
        icon: 'correlation',
      },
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

const clean = (path: string): string => (path.length > 1 ? path.replace(/\/+$/, '') : path);

// No display class here: each button sets its own, so `hidden` never competes with `inline-flex`.
const iconButton =
  'size-10 shrink-0 items-center justify-center rounded-md text-sidebar-foreground hover:bg-sidebar-accent';

/**
 * X-1: application shell. Collapsible side menu (a drawer below the md breakpoint, Sign out under
 * Settings when signed in), sticky top bar with the page title. The active run is chosen in W-14.
 */
export function Shell({ children }: { children: ReactNode }) {
  const { t } = useT();
  const auth = useAuth();
  const runs = useRuns();
  const path = clean(usePathname() ?? '/');
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  /** Collapsed menu: why the entry under the pointer or the focus is off, beside it (the menu itself would clip it). */
  const [tip, setTip] = useState<{ text: string; top: number } | null>(null);
  // ADR 0028: the dashboard is open to guests (signed out); they see the showcase runs and can sign in from the menu.
  const guest = auth.enabled && !auth.user;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const current = [...GROUPS.flatMap((g) => g.items), DOCS, SETTINGS].find((item) => item.href === path);

  // The landing page has its own header and footer.
  if (path === ROUTES.home) return <>{children}</>;

  const noDataset = navBlock(ROUTES.algorithms, auth, runs) === 'dataset';

  const navLink = (item: NavItem) => {
    const isCurrent = item === current;
    const why = navBlock(item.href, auth, runs);
    if (why) {
      const reason = t(`nav.why.${why}`);
      const show = (e: SyntheticEvent<HTMLElement>) => {
        if (!collapsed) return;
        const box = e.currentTarget.getBoundingClientRect();
        setTip({ text: `${t(item.key)}: ${reason}`, top: box.top + box.height / 2 });
      };
      return (
        <div key={item.href}>
          {/* Off but still reachable with the keyboard, so its reason can be read. */}
          <span
            role="link"
            aria-disabled="true"
            aria-current={isCurrent ? 'page' : undefined}
            aria-describedby={why === 'dataset' ? 'nav-why-dataset' : 'nav-why-create'}
            tabIndex={0}
            onMouseEnter={show}
            onFocus={show}
            onMouseLeave={() => setTip(null)}
            onBlur={() => setTip(null)}
            className={`text-muted-foreground flex min-h-11 cursor-not-allowed items-center gap-3 rounded-md px-3 text-sm font-medium whitespace-nowrap md:min-h-10 ${collapsed ? 'md:justify-center md:px-0' : ''} ${isCurrent ? 'bg-sidebar-accent' : ''}`}
          >
            <Icon name={item.icon} />
            <span className={collapsed ? 'md:sr-only' : ''}>{t(item.key)}</span>
            <span className={`ml-auto ${collapsed ? 'md:hidden' : ''}`}>
              <Icon name="lock" size={14} />
            </span>
          </span>
          {why !== 'dataset' && (
            <p
              id="nav-why-create"
              className={`text-muted-foreground pr-3 pb-1.5 pl-10 text-xs ${collapsed ? 'md:sr-only' : ''}`}
            >
              {reason}
            </p>
          )}
        </div>
      );
    }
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
            href={dashboardHome(auth)}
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
          {GROUPS.map((g, i) => (
            <div key={g.label} className={`flex flex-col gap-0.5 ${i > 0 ? 'mt-2' : ''}`}>
              {/* Once, above the first of the groups that need a dataset. */}
              {noDataset && i === 1 && (
                <p
                  id="nav-why-dataset"
                  className={`border-sidebar-border text-muted-foreground mx-3 mb-1 border-t pt-2.5 text-xs ${collapsed ? 'md:sr-only' : ''}`}
                >
                  {t('nav.why.dataset')}
                </p>
              )}
              <p
                className={`text-muted-foreground px-3 py-1 text-xs font-medium ${collapsed ? 'md:sr-only' : ''}`}
              >
                {t(g.label)}
              </p>
              {/* Runs are started on the server: without it, Create has nothing to offer. Compare
                  Environments needs the active dataset in both environments (without any dataset it is off like the
                  other pages, not hidden). */}
              {g.items
                .filter((item) => auth.enabled || item.href !== ROUTES.create)
                .filter((item) => runs.comparable || noDataset || item.href !== ROUTES.compareEnvironments)
                .map(navLink)}
            </div>
          ))}
        </nav>
        <nav
          aria-label={t('nav.settings')}
          className="border-sidebar-border mt-auto flex flex-col gap-0.5 border-t pt-2"
        >
          {navLink(DOCS)}
          {navLink(SETTINGS)}
          {(guest || auth.account) && (
            <p
              className={`text-muted-foreground flex min-h-9 items-center gap-3 px-3 text-xs font-medium ${collapsed ? 'md:sr-only' : ''}`}
            >
              <Icon name="user" size={16} />
              {t(guest ? 'account.guest' : (`account.type.${auth.account!.type}` as Key))}
            </p>
          )}
          {guest && (
            <a
              href={`${ROUTES.home}#sign-in`}
              title={collapsed ? t('auth.signIn') : undefined}
              className={`text-sidebar-foreground hover:bg-sidebar-accent [&>svg]:text-muted-foreground flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium whitespace-nowrap md:min-h-10 ${collapsed ? 'md:justify-center md:px-0' : ''}`}
            >
              <Icon name="forward" />
              <span className={collapsed ? 'md:sr-only' : ''}>{t('auth.signIn')}</span>
            </a>
          )}
          {auth.enabled && auth.user && (
            <button
              type="button"
              onClick={auth.signOut}
              title={t('auth.signedIn', {
                name: String(auth.user.profile.email ?? auth.user.profile.sub),
              })}
              className={`text-sidebar-foreground hover:bg-sidebar-accent [&>svg]:text-muted-foreground flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium whitespace-nowrap md:min-h-10 ${collapsed ? 'md:justify-center md:px-0' : ''}`}
            >
              <Icon name="logout" />
              <span className={collapsed ? 'md:sr-only' : ''}>{t('auth.signOut')}</span>
            </button>
          )}
        </nav>
      </aside>
      {tip && (
        // Read through aria-describedby; this is its visible copy.
        <div
          aria-hidden="true"
          style={{ top: tip.top }}
          className="border-border bg-card text-card-foreground pointer-events-none fixed left-17 z-50 hidden w-max max-w-72 -translate-y-1/2 rounded-md border px-2.5 py-1.5 text-sm shadow-md md:block"
        >
          {tip.text}
        </div>
      )}
      {open && (
        <div
          aria-hidden="true"
          className="bg-foreground/50 fixed inset-0 z-30 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="dark border-border bg-secondary text-foreground sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2 md:px-6 md:py-3">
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
        </header>
        <main className="mx-auto w-full max-w-screen-xl px-4 pt-6 pb-12 md:px-6 md:pt-8 md:pb-16">
          {children}
        </main>
      </div>
    </div>
  );
}
