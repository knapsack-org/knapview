import { DEFAULT_CORRELATION, runUseCase } from '@/api/types';
import { Histogram } from '@/charts/Histogram';
import { EmptyState } from '@/components/bits';
import {
  AlgorithmsConfig,
  EnvironmentsConfig,
  InstanceSummary,
  algoItemsOfRun,
  envInfoOfRun,
} from '@/components/config';
import { Simulation3dView } from '@/components/simulation-3d/simulation-3d-view';
import { WidgetCard } from '@/components/WidgetCard';
import type { Run } from '@/data/schema';
import { INSTANCE } from '@/domain/colors';
import { useRuns } from '@/state/RunsProvider';
import { useLabels } from './common';

/**
 * W-14 — the active dataset in the layout of W-11: its instances (read only), the environment the analysis pages
 * use (one of the loaded runs) and the algorithms they show (ADR 0012).
 */
export function W02ActiveDataset() {
  const { t } = useLabels();
  const { runs, activeSlot, activeFull, datasetSlots, setActive, setShown, hidden } = useRuns();
  const run = activeFull?.run;
  if (!run)
    return (
      <WidgetCard id="W-14" kind="plain" title={t('w14.name')}>
        <p className="text-muted-foreground py-6 text-center text-sm">{t('w14.empty')}</p>
      </WidgetCard>
    );
  const section = 'text-foreground mb-3 text-sm font-semibold';
  return (
    <WidgetCard id="W-14" kind="plain" title={t('w14.name')}>
      <div className="space-y-8">
        <section>
          <h3 className={section}>{t('w11.instances')}</h3>
          <InstanceSummary
            useCase={runUseCase(run)}
            values={run.instance_config}
            correlation={run.instance_config.correlation ?? DEFAULT_CORRELATION}
            algorithms={run.algorithms}
            environments={datasetSlots.flatMap((env) => {
              const loaded = runs[env];
              const vm = loaded?.run.server?.vm;
              return loaded
                ? [{ env, machine: vm ? `${vm.type} · ${vm.market} · ${vm.vcpus} vCPU` : undefined }]
                : [];
            })}
          />
          <Simulation3dView
            useCase={runUseCase(run)}
            values={run.instance_config}
            correlation={run.instance_config.correlation ?? DEFAULT_CORRELATION}
          />
        </section>
        <section>
          {/* The table's first cell names the section; the heading stays for screen readers. */}
          <h3 className="sr-only">{t('w11.environments')}</h3>
          <EnvironmentsConfig
            mode="select"
            single
            envs={datasetSlots.flatMap((slot) => {
              const loaded = runs[slot];
              return loaded ? [envInfoOfRun(slot, loaded.run, loaded.fileName)] : [];
            })}
            selected={activeSlot ? [activeSlot] : []}
            onToggle={(slot, on) => on && setActive(slot)}
            hint={t('w14.envHint')}
          />
        </section>
        <section>
          <h3 className={section}>{t('w11.algorithms')}</h3>
          <AlgorithmsConfig
            mode="select"
            items={algoItemsOfRun(run)}
            selected={run.algorithms.filter((a) => !hidden.has(a))}
            onToggle={setShown}
            onSelectAll={() => run.algorithms.forEach((a) => setShown(a, true))}
            onClear={() => run.algorithms.forEach((a) => a !== run.reference_algorithm && setShown(a, false))}
            hint={t('w14.algorithmsHint')}
          />
        </section>
      </div>
    </WidgetCard>
  );
}

/** W-22 — distribution of the instance sizes. Hidden since 2026-11-30 (backlog T6): no page shows it. */
export function W15Sizes({ run }: { run: Run }) {
  const { t, f, noData } = useLabels();
  return (
    <WidgetCard
      id="W-22"
      title={t('w22.title')}
      data={{ columns: [t('col.instance'), t('axis.items')], rows: run.instances.map((i) => [i.id, i.n]) }}
    >
      <Histogram
        values={run.instances.map((i) => i.n)}
        thresholds={10}
        color={INSTANCE}
        xLabel={t('axis.items')}
        yLabel={t('axis.instances')}
        format={(v) => f.int(v)}
        height={240}
        ariaLabel={t('w22.title')}
        noData={noData}
      />
    </WidgetCard>
  );
}

/** Active: the dataset the analysis pages use (W-14). */
export function ActiveView() {
  const { ready } = useRuns();
  return <div className="space-y-6">{ready ? <W02ActiveDataset /> : <EmptyState />}</div>;
}
