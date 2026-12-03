import { useId, useState, type ReactNode } from 'react';
import { ENVIRONMENTS, type AlgorithmCatalog, type Environment, type MeResponse } from '@/api/types';
import { useAuth } from '@/auth/AuthProvider';
import { Loading, Notice, Skeleton } from '@/components/bits';
import { ENV_LABEL, EnvironmentsConfig } from '@/components/config';
import { SettingsRow } from '@/components/SettingsRow';
import type { Key } from '@/i18n/en';
import { useT } from '@/i18n/useT';
import { ROUTES } from '@/lib/nav';
import {
  accountComputers,
  accountMaxCount,
  COUNT_CHOICES,
  runPlan,
  useSimulationSettings,
  type AlgorithmValues,
} from '@/state/simulation-settings';
import {
  accountCatalog,
  algorithmDefaults,
  AlgorithmsForm,
  CatalogError,
  catalogAlgorithms,
  changedSettings,
  useBlockedAlgorithms,
  useCatalog,
  type AlgorithmChoice,
  type FormError,
} from './RunView';

/** Number of simulations: every choice is shown, those above `max` are off, and `reason` says why. */
function CountRow({
  value,
  max,
  reason,
  onChange,
}: {
  /** null = none selected. */
  value: number | null;
  max: number;
  reason: string | null;
  onChange?: (count: number) => void;
}) {
  const { t, f } = useT();
  const id = useId();
  return (
    <SettingsRow id={`${id}-title`} title={t('cfg.inst.count')} description={t('settings.sim.count')}>
      <fieldset className="space-y-2" aria-describedby={reason ? `${id}-why` : undefined}>
        <legend className="sr-only">{t('cfg.inst.count')}</legend>
        <div className="flex flex-wrap gap-2">
          {COUNT_CHOICES.map((n) => {
            const off = n > max;
            const on = n === value;
            return (
              <label
                key={n}
                className={`has-focus-visible:outline-ring inline-flex h-10 min-w-16 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium tabular-nums has-focus-visible:outline-2 has-focus-visible:outline-offset-2 ${
                  off
                    ? 'border-border text-muted-foreground cursor-not-allowed border-dashed'
                    : on
                      ? 'border-foreground bg-accent text-foreground ring-foreground cursor-pointer ring-1'
                      : 'border-input bg-background text-foreground hover:bg-accent cursor-pointer'
                }`}
              >
                <input
                  type="radio"
                  name={`${id}-count`}
                  value={n}
                  checked={on}
                  disabled={off}
                  onChange={() => onChange?.(n)}
                  className="accent-primary size-4 shrink-0"
                />
                {f.int(n)}
              </label>
            );
          })}
        </div>
        {reason && (
          <p id={`${id}-why`} className="text-muted-foreground text-sm">
            {reason}
          </p>
        )}
      </fieldset>
    </SettingsRow>
  );
}

/** Nobody can run simulations from here: a guest, or an account without a type. Nothing can be changed. */
function LockedSettings({ guest }: { guest: boolean }) {
  const { t } = useT();
  return (
    <div className="divide-border divide-y">
      <div className="space-y-3 px-4 py-4 md:px-5">
        <Notice tone="info">{t(guest ? 'settings.sim.guest' : 'settings.sim.viewer')}</Notice>
        {guest && (
          <a
            href={`${ROUTES.home}#sign-in`}
            className="bg-primary text-primary-foreground inline-flex h-9 items-center rounded-md px-4 text-sm font-medium hover:opacity-90"
          >
            {t('auth.signIn')}
          </a>
        )}
      </div>
      <CountRow value={null} max={0} reason={t('settings.sim.none')} />
      <SettingsRow
        id="settings-sim-environments"
        title={t('w11.environments')}
        description={t('settings.sim.environments')}
      >
        <p className="text-foreground text-sm font-medium">{ENV_LABEL.python}</p>
      </SettingsRow>
    </div>
  );
}

/**
 * What to save of the algorithm settings as typed: a valid value replaces the saved one (a default removes it), an
 * invalid one leaves it, and what this catalog does not have stays.
 */
export function configToSave(
  saved: AlgorithmValues,
  catalog: AlgorithmCatalog,
  config: AlgorithmChoice['config'],
): { config: AlgorithmValues; errors: FormError[] } {
  const algos = catalogAlgorithms(catalog);
  const errors: FormError[] = [];
  const next: AlgorithmValues = { ...saved };
  const changed = changedSettings(algos, config, catalog, errors);
  for (const { id } of algos) {
    const prefix = `algorithm_config.${id}.`;
    const kept = errors
      .filter((e) => e.path.startsWith(prefix))
      .map((e) => e.path.slice(prefix.length))
      .filter((k) => saved[id]?.[k] !== undefined)
      .map((k) => [k, saved[id][k]] as const);
    const values = { ...changed[id], ...Object.fromEntries(kept) };
    if (Object.keys(values).length > 0) next[id] = values;
    else delete next[id];
  }
  return { config: next, errors };
}

function Editor({ catalog, account }: { catalog: AlgorithmCatalog; account: MeResponse | null }) {
  const { t, f } = useT();
  const [settings, update] = useSimulationSettings();
  const rules = account?.rules;
  const max = accountMaxCount(rules);
  const available = ENVIRONMENTS.filter((env) => catalog[env]);
  const plan = runPlan(settings, available, rules, null);
  const computers = accountComputers(rules);
  const algos = catalogAlgorithms(catalog);
  const blocked = useBlockedAlgorithms(account);
  // As shown, also while it is not valid: only what is valid is saved.
  const [environments, setEnvironments] = useState(plan.environments);
  const [choice, setChoice] = useState<AlgorithmChoice>(() => algorithmDefaults(catalog, settings));
  const enough = algos.some((a) => !a.reference && choice.algorithms.includes(a.id));
  const errors: FormError[] = [
    ...configToSave(settings.config, catalog, choice.config).errors,
    ...(enough ? [] : [{ path: 'algorithms', key: 'w11.err.algorithms' as Key }]),
  ];
  const notSaved = errors.length > 0 || environments.length === 0;

  const toggle = (env: Environment, on: boolean) => {
    const next = available.filter((e) => (e === env ? on : environments.includes(e)));
    setEnvironments(next);
    if (next.length === 0) return;
    // An environment this account cannot use now keeps its saved choice.
    update((s) => ({
      environments: ENVIRONMENTS.filter((e) =>
        available.includes(e) ? next.includes(e) : s.environments?.includes(e),
      ),
    }));
  };
  const select = (algorithms: string[]) => {
    setChoice((c) => ({ ...c, algorithms }));
    if (!algos.some((a) => !a.reference && algorithms.includes(a.id))) return;
    update((s) => ({
      off: [
        ...s.off.filter((id) => !algos.some((a) => a.id === id)),
        ...algos.filter((a) => !a.reference && !algorithms.includes(a.id)).map((a) => a.id),
      ],
    }));
  };
  const setValue = (id: string, key: string, value: string | boolean) => {
    const config = { ...choice.config, [id]: { ...choice.config[id], [key]: value } };
    setChoice((c) => ({ ...c, config }));
    update((s) => ({ config: configToSave(s.config, catalog, config).config }));
  };

  return (
    <div className="divide-border divide-y">
      <CountRow
        value={plan.count}
        max={max}
        reason={
          COUNT_CHOICES.some((n) => n > max)
            ? t('settings.sim.max', {
                type: account ? t(`account.type.${account.type}` as Key) : '',
                max: f.int(max),
              })
            : null
        }
        onChange={(count) => update(() => ({ count }))}
      />
      <SettingsRow
        stacked
        id="settings-sim-environments"
        title={t('w11.environments')}
        description={t('settings.sim.environments')}
      >
        <EnvironmentsConfig
          mode="select"
          defaultView="advanced"
          envs={ENVIRONMENTS.map((env) => ({ env, environment: catalog[env]?.environment }))}
          selected={environments}
          error={environments.length === 0 ? t('w11.err.environments') : undefined}
          computers={
            // shortcut: only the production build offers computers (local launchers ignore them); a server flag
            // would be the upgrade if a hosted test environment appears.
            import.meta.env.PROD
              ? {
                  options: computers.map((c) => ({ value: c.id, label: c.label })),
                  value: runPlan({ ...settings, environments: null }, available, rules, null).computers,
                  onChange: (env, id) => update((s) => ({ computers: { ...s.computers, [env]: id } })),
                }
              : undefined
          }
          onToggle={toggle}
        />
      </SettingsRow>
      <SettingsRow
        stacked
        id="settings-sim-algorithms"
        title={t('w11.algorithms')}
        description={t('settings.sim.algorithms')}
      >
        <div className="space-y-3">
          {blocked && <Notice tone="info">{blocked}</Notice>}
          <AlgorithmsForm
            catalog={catalog}
            algos={algos}
            values={choice}
            onSelected={select}
            onConfig={setValue}
            errors={errors}
            hint={t('w11.algorithmsHint')}
          />
        </div>
      </SettingsRow>
      <p
        role="status"
        className={`px-4 py-3 text-sm md:px-5 ${notSaved ? 'text-destructive' : 'text-muted-foreground'}`}
      >
        {t(notSaved ? 'settings.sim.notSaved' : 'settings.sim.saved')}
      </p>
    </div>
  );
}

function SignedInSettings({ account }: { account: MeResponse | null }) {
  const { catalog, error, retry } = useCatalog();
  if (error)
    return (
      <Padded>
        <CatalogError error={error} retry={retry} />
      </Padded>
    );
  if (!catalog) return <SettingsSkeleton />;
  return <Editor catalog={accountCatalog(catalog, account?.rules)} account={account} />;
}

const Padded = ({ children }: { children: ReactNode }) => <div className="p-4 md:p-5">{children}</div>;

function SettingsSkeleton() {
  return (
    <Loading className="space-y-4 p-4 md:p-5">
      <Skeleton className="h-14" />
      <Skeleton className="h-40" />
      <Skeleton className="h-80" />
    </Loading>
  );
}

/**
 * Settings › Simulation (ADR 0034): what new runs start with, saved in this browser for each user. Only a signed-in
 * account that can run loads the catalog (it needs a token).
 */
export function SimulationSettings() {
  const { t } = useT();
  const auth = useAuth();
  if (!auth.enabled)
    return (
      <Padded>
        <Notice tone="info">{t('settings.sim.noServer')}</Notice>
      </Padded>
    );
  if (!auth.ready || (auth.user && auth.account === undefined)) return <SettingsSkeleton />;
  if (!auth.user) return <LockedSettings guest />;
  if (auth.account?.type === 'viewer') return <LockedSettings guest={false} />;
  return <SignedInSettings key={auth.user.profile.sub} account={auth.account ?? null} />;
}
