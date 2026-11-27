import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import { saveLogin, savedLogin } from '@/auth/savedLogin';
import { Icon } from '@/components/Icon';
import type { Key } from '@/i18n/en';
import { useT } from '@/i18n/useT';
import { Link, ROUTES } from '@/lib/nav';

// Landing page (same structure as the NexusBench one): header, dark hero, feature cards, invite, footer.
// Illustrations use the palette tokens, so they follow the chosen palette.
const SURFACE = 'var(--color-card)';
const INK = 'var(--color-primary)';
const BLUE = 'var(--color-highlight)';
const TEAL = 'var(--color-success)';
const AMBER = 'var(--color-warning)';

const FEATURES = ['load', 'quality', 'instances', 'environments', 'server'] as const;
type FeatureId = (typeof FEATURES)[number];

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 96 96"
      width="72"
      height="72"
      aria-hidden="true"
      focusable="false"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const ART: Record<FeatureId, () => ReactNode> = {
  // A file dropped into one of two slots.
  load: () => (
    <Frame>
      <rect x="10" y="54" width="34" height="30" rx="6" fill={SURFACE} stroke={INK} strokeWidth="2.5" />
      <rect x="52" y="54" width="34" height="30" rx="6" fill={SURFACE} stroke={INK} strokeWidth="2.5" />
      <path d="M30 10h20l10 10v22H30z" fill={SURFACE} stroke={BLUE} strokeWidth="2.5" />
      <path d="M45 46v10m-5-5 5 5 5-5" stroke={BLUE} strokeWidth="2.5" />
      <rect x="18" y="66" width="18" height="4" rx="2" fill={TEAL} />
    </Frame>
  ),
  // Bars of value with the optimum line and a gap marker.
  quality: () => (
    <Frame>
      <path d="M12 84h72" stroke={INK} strokeWidth="2.5" />
      <path d="M12 24h72" stroke={INK} strokeWidth="1.5" strokeDasharray="4 4" opacity="0.6" />
      <rect x="18" y="24" width="14" height="60" rx="3" fill={TEAL} />
      <rect x="41" y="32" width="14" height="52" rx="3" fill={BLUE} />
      <rect x="64" y="44" width="14" height="40" rx="3" fill={AMBER} />
      <path d="M71 26v14" stroke={AMBER} strokeWidth="2.5" />
    </Frame>
  ),
  // A grid of items, one picked out.
  instances: () => (
    <Frame>
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => (
          <rect
            key={`${r}-${c}`}
            x={16 + c * 24}
            y={16 + r * 24}
            width="18"
            height="18"
            rx="4"
            fill={r === 1 && c === 1 ? BLUE : SURFACE}
            stroke={r === 1 && c === 1 ? BLUE : INK}
            strokeWidth="2"
            opacity={r === 1 && c === 1 ? 1 : 0.6}
          />
        )),
      )}
    </Frame>
  ),
  // Two columns of the same measures, matching rows.
  environments: () => (
    <Frame>
      <rect x="10" y="14" width="34" height="68" rx="7" fill={SURFACE} stroke={INK} strokeWidth="2.5" />
      <rect x="52" y="14" width="34" height="68" rx="7" fill={SURFACE} stroke={INK} strokeWidth="2.5" />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="17" y={28 + i * 16} width={18 - i * 3} height="5" rx="2.5" fill={TEAL} />
          <rect x="59" y={28 + i * 16} width={18 - i * 3} height="5" rx="2.5" fill={BLUE} />
        </g>
      ))}
    </Frame>
  ),
  // A server with a progress bar.
  server: () => (
    <Frame>
      <rect x="14" y="16" width="68" height="26" rx="6" fill={SURFACE} stroke={INK} strokeWidth="2.5" />
      <rect x="14" y="48" width="68" height="26" rx="6" fill={SURFACE} stroke={INK} strokeWidth="2.5" />
      <circle cx="26" cy="29" r="3.5" fill={TEAL} />
      <circle cx="26" cy="61" r="3.5" fill={AMBER} />
      <rect x="36" y="27" width="38" height="5" rx="2.5" fill={INK} opacity="0.25" />
      <rect x="36" y="27" width="26" height="5" rx="2.5" fill={BLUE} />
      <rect x="36" y="59" width="38" height="5" rx="2.5" fill={INK} opacity="0.25" />
    </Frame>
  ),
};

/** Decorative scatter (gap against time) behind the hero text. */
function HeroArt() {
  const dots = [
    [8, 70],
    [14, 52],
    [20, 64],
    [27, 38],
    [33, 58],
    [40, 30],
    [46, 47],
    [52, 22],
    [58, 40],
    [64, 18],
    [70, 33],
    [76, 14],
  ];
  return (
    <svg
      viewBox="0 0 100 80"
      preserveAspectRatio="xMinYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      <g stroke="var(--color-border)" strokeWidth="0.25" opacity="0.6">
        {[16, 32, 48, 64].map((y) => (
          <path key={y} d={`M0 ${y}H100`} />
        ))}
      </g>
      {dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.6" fill={[BLUE, TEAL, AMBER][i % 3]} opacity="0.85" />
      ))}
    </svg>
  );
}

const pill =
  'inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90';
/** The guest entry beside Sign in (ADR 0028): outlined, so Sign in stays the main action. */
const outline =
  'inline-flex h-10 items-center gap-1.5 rounded-full border border-input px-4 text-sm font-semibold text-foreground hover:bg-accent';

// Sign-in form in the style of the Portfolio contact form (portfolio-org/frontend Contact.tsx): centred heading,
// one raised card, small uppercase mono labels above the inputs, a full-width submit locked until the fields are valid.
const label = 'block font-mono text-xs font-medium tracking-[0.08em] text-muted-foreground uppercase';
const field =
  'w-full rounded-md border border-input bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-highlight focus:ring-1 focus:ring-highlight focus:outline-none';
const input = `mt-1.5 ${field}`;
const EMAIL = /^\S+@\S+\.\S+$/;

/** Password input with a show / hide button inside its right edge (one `shown` state for every password field). */
function PasswordField(props: {
  id: string;
  name: string;
  autoComplete: 'current-password' | 'new-password';
  value: string;
  onChange: (value: string) => void;
  shown: boolean;
  onToggle: () => void;
  autoFocus?: boolean;
  describedBy?: string;
}) {
  const { t } = useT();
  return (
    <div className="relative mt-1.5">
      <input
        id={props.id}
        name={props.name}
        type={props.shown ? 'text' : 'password'}
        autoComplete={props.autoComplete}
        required
        autoFocus={props.autoFocus}
        aria-describedby={props.describedBy}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className={`${field} pr-11`}
      />
      <button
        type="button"
        onClick={props.onToggle}
        aria-label={t('landing.signIn.showPassword')}
        aria-pressed={props.shown}
        aria-controls={props.id}
        title={t(props.shown ? 'landing.signIn.hidePassword' : 'landing.signIn.showPassword')}
        className="text-muted-foreground hover:text-foreground focus-visible:ring-highlight absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md focus-visible:ring-2 focus-visible:outline-none"
      >
        <Icon name={props.shown ? 'eyeOff' : 'eye'} />
      </button>
    </div>
  );
}

const ERRORS: Record<string, Key> = {
  NotAuthorizedException: 'landing.signIn.err.credentials',
  UserNotFoundException: 'landing.signIn.err.credentials',
  InvalidPasswordException: 'landing.signIn.err.newPassword',
  PasswordResetRequiredException: 'landing.signIn.err.reset',
  TooManyRequestsException: 'landing.signIn.err.tooMany',
  LimitExceededException: 'landing.signIn.err.tooMany',
};

function SignInForm() {
  const { t } = useT();
  const { passwordSignIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState<string | null>(null); // set once Cognito asks for one
  const [shown, setShown] = useState(false);
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Key | null>(null);
  const askedFor = useRef<string | null>(null);

  // A valid email typed by hand (not picked from the browser's autofill list, which fills the password itself):
  // ask the browser once for the saved login. Chromium only; it may show its account chooser.
  const offerSavedLogin = async () => {
    const value = email.trim().toLowerCase();
    if (!EMAIL.test(value) || password !== '' || newPassword !== null || askedFor.current === value) return;
    askedFor.current = value;
    const login = await savedLogin();
    if (!login) return;
    setEmail(login.id);
    setPassword(login.password);
  };

  const valid = EMAIL.test(email.trim()) && password !== '' && newPassword !== '';
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid || busy || !passwordSignIn) return;
    setBusy(true);
    setError(null);
    try {
      const result = await passwordSignIn(email.trim(), password, {
        newPassword: newPassword ?? undefined,
        remember,
      });
      if (result === 'newPassword') setNewPassword('');
      else saveLogin(email.trim(), newPassword ?? password);
    } catch (err) {
      setError(ERRORS[(err as Error).name] ?? 'landing.signIn.err.other');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="sign-in-email" className={label}>
          {t('landing.signIn.email')}
        </label>
        <input
          id="sign-in-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => void offerSavedLogin()}
          placeholder={t('landing.signIn.emailPlaceholder')}
          className={input}
        />
      </div>
      <div>
        <label htmlFor="sign-in-password" className={label}>
          {t(newPassword === null ? 'landing.signIn.password' : 'landing.signIn.temporaryPassword')}
        </label>
        <PasswordField
          id="sign-in-password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          shown={shown}
          onToggle={() => setShown((s) => !s)}
        />
      </div>
      {newPassword !== null && (
        <div>
          <label htmlFor="sign-in-new-password" className={label}>
            {t('landing.signIn.newPassword')}
          </label>
          <PasswordField
            id="sign-in-new-password"
            name="new-password"
            autoComplete="new-password"
            autoFocus
            describedBy="sign-in-new-password-hint"
            value={newPassword}
            onChange={setNewPassword}
            shown={shown}
            onToggle={() => setShown((s) => !s)}
          />
          <p id="sign-in-new-password-hint" className="text-muted-foreground mt-1.5 text-sm">
            {t('landing.signIn.newPasswordHint')}
          </p>
        </div>
      )}
      <div>
        <label className="text-foreground inline-flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            aria-describedby="sign-in-remember-hint"
            className="accent-primary size-4"
          />
          {t('landing.signIn.remember')}
        </label>
        <p id="sign-in-remember-hint" className="text-muted-foreground mt-1 text-xs">
          {t('landing.signIn.rememberHint')}
        </p>
      </div>
      {error && (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/10 rounded-md border px-4 py-3 text-sm"
        >
          <p className="text-destructive font-medium">{t('landing.signIn.errorTitle')}</p>
          <p className="text-muted-foreground mt-1">{t(error)}</p>
        </div>
      )}
      <button
        type="submit"
        disabled={!valid || busy}
        className={`${pill} h-11 w-full justify-center disabled:cursor-not-allowed disabled:opacity-50`}
      >
        {busy
          ? t('landing.signIn.submitting')
          : t(newPassword === null ? 'auth.signIn' : 'landing.signIn.setPassword')}
      </button>
    </form>
  );
}

export function LandingView() {
  const { t, locale, setLocale } = useT();
  const auth = useAuth();
  const needsSignIn = auth.enabled && !auth.user;

  // The menu's Sign in links to /#sign-in: the page renders after the browser's fragment jump, so scroll here.
  useEffect(() => {
    if (needsSignIn && window.location.hash === '#sign-in')
      document.getElementById('sign-in')?.scrollIntoView();
  }, [needsSignIn]);

  /** ADR 0028: the dashboard as a guest (showcase runs, read only), beside Sign in. */
  const guest = (big = false, short = false) => (
    <Link href={ROUTES.select} className={`${outline} ${big ? 'h-12 px-6 text-base' : ''}`}>
      {short ? (
        <>
          <span className="sm:hidden">{t('landing.guestShort')}</span>
          <span className="hidden sm:inline">{t('landing.guest')}</span>
        </>
      ) : (
        t('landing.guest')
      )}
    </Link>
  );

  // Signed out on a site with sign-in: the action goes down to the sign-in form.
  const action = (label: Key, big = false, short?: Key) =>
    needsSignIn ? (
      <a
        href="#sign-in"
        // Scroll to the section and type straight away (a plain fragment jump would leave focus on the link).
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('sign-in')?.scrollIntoView();
          document.getElementById('sign-in-email')?.focus({ preventScroll: true });
          history.replaceState(null, '', '#sign-in');
        }}
        className={`${pill} ${big ? 'h-12 px-6 text-base' : ''}`}
      >
        {t('auth.signIn')}
        <Icon name="forward" />
      </a>
    ) : (
      <Link
        href={auth.enabled ? ROUTES.create : ROUTES.select}
        className={`${pill} ${big ? 'h-12 px-6 text-base' : ''}`}
      >
        {short ? (
          <>
            <span className="sm:hidden">{t(short)}</span>
            <span className="hidden sm:inline">{t(label)}</span>
          </>
        ) : (
          t(label)
        )}
        <Icon name="forward" />
      </Link>
    );

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <a
        href="#main"
        className="bg-primary text-primary-foreground sr-only rounded-full px-4 py-2 text-sm font-semibold focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
      >
        {t('landing.skip')}
      </a>

      <header className="border-border bg-card border-b">
        <div className="mx-auto flex h-16 w-full max-w-[1100px] items-center justify-between gap-2 px-4 sm:px-6">
          <Link
            href={ROUTES.home}
            aria-label={t('landing.home')}
            className="text-foreground text-xl font-semibold tracking-tight"
          >
            {t('app.title')}
          </Link>
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label={t('lang.label')}
              className="border-input flex gap-0.5 rounded-full border p-0.5"
            >
              {(['en', 'fr'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  lang={l}
                  aria-pressed={locale === l}
                  onClick={() => setLocale(l)}
                  className={`h-8 rounded-full px-3 text-sm uppercase ${locale === l ? 'bg-accent text-foreground font-semibold' : 'text-muted-foreground hover:bg-accent font-medium'}`}
                >
                  {l}
                </button>
              ))}
            </div>
            {needsSignIn && guest(false, true)}
            {action('landing.openDashboard', false, 'landing.openDashboardShort')}
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {/* HERO: the palette's dark surface, a decorative scatter, two scrims so the right-aligned text keeps its contrast. */}
        <section aria-labelledby="hero-title" className="dark bg-background relative overflow-hidden">
          <HeroArt />
          <div className="from-background via-background/80 to-background/30 absolute inset-0 bg-linear-to-l" />
          <div className="from-background/60 absolute inset-0 bg-linear-to-t via-transparent to-transparent" />
          <div className="relative mx-auto flex min-h-[420px] w-full max-w-[1100px] items-center px-6 py-20 md:min-h-[520px]">
            <div className="text-foreground ml-auto max-w-[520px] text-right">
              <h1 id="hero-title" className="mb-4 text-4xl font-semibold tracking-tight sm:text-5xl">
                {t('landing.hero.title')}
              </h1>
              <p className="text-foreground/90 text-lg">{t('landing.hero.lead')}</p>
              {needsSignIn && (
                <div className="mt-8 flex flex-wrap justify-end gap-3">
                  {guest(true)}
                  {action('landing.openDashboard', true)}
                </div>
              )}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="features-title"
          className="mx-auto w-full max-w-[1100px] px-4 py-16 sm:px-6 sm:py-24"
        >
          <p className="text-highlight text-xs font-semibold tracking-[0.08em] uppercase">
            {t('landing.features.overline')}
          </p>
          <h2
            id="features-title"
            className="mt-2 max-w-[24ch] text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            {t('landing.features.heading')}
          </h2>
          <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-6">
            {FEATURES.map((id, i) => {
              const Art = ART[id];
              return (
                <li
                  key={id}
                  className={`border-border bg-card flex flex-col gap-4 rounded-xl border p-6 shadow-sm sm:p-7 ${
                    i < 3 ? 'lg:col-span-2' : 'lg:col-span-3'
                  } ${i === 4 ? 'md:col-span-2 lg:col-span-3' : ''}`}
                >
                  <div className="bg-muted flex size-[88px] items-center justify-center rounded-xl">
                    <Art />
                  </div>
                  <h3 className="text-lg font-semibold">{t(`landing.f.${id}.title` as Key)}</h3>
                  <p className="text-muted-foreground leading-relaxed">{t(`landing.f.${id}.body` as Key)}</p>
                </li>
              );
            })}
          </ul>
        </section>

        {needsSignIn ? (
          <section
            id="sign-in"
            aria-labelledby="sign-in-title"
            className="mx-auto w-full max-w-[1100px] scroll-mt-6 px-4 pb-20 text-center sm:px-6 sm:pb-28"
          >
            <p className="text-highlight text-xs font-semibold tracking-[0.08em] uppercase">
              {t('landing.signIn.overline')}
            </p>
            <h2 id="sign-in-title" className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              {t('landing.signIn.heading')}
            </h2>
            <p className="text-muted-foreground mx-auto mt-3 max-w-[56ch] text-lg">
              {t('landing.invite.bodySignIn')}
            </p>
            <div className="border-border bg-muted mx-auto mt-10 max-w-xl rounded-xl border p-6 text-left sm:mt-12 sm:p-8">
              <SignInForm />
            </div>
          </section>
        ) : (
          <section
            aria-labelledby="invite-title"
            className="mx-auto w-full max-w-[1100px] px-4 pb-20 sm:px-6 sm:pb-28"
          >
            <div className="dark bg-background text-foreground flex flex-col items-start justify-between gap-6 rounded-xl p-8 sm:flex-row sm:items-center sm:p-12">
              <div className="max-w-[56ch]">
                <h2 id="invite-title" className="text-2xl font-semibold tracking-tight">
                  {t('landing.invite.heading')}
                </h2>
                <p className="text-muted-foreground mt-2 text-lg">{t('landing.invite.body')}</p>
              </div>
              <div className="shrink-0">{action('landing.openDashboard', true)}</div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-border border-t">
        <p className="text-muted-foreground mx-auto w-full max-w-[1100px] px-4 py-6 text-sm sm:px-6">
          {t('landing.footer')}
        </p>
      </footer>
    </div>
  );
}
