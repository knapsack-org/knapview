'use client';

import type { BarCategory } from '@/charts/BarChart';
import type { LegendItem } from '@/charts/frame';
import type { Run } from '@/data/schema';
import {
  algoColor,
  algoInk,
  algoShape,
  algoShort,
  familyColor,
  familyInk,
  familyShape,
  familyShort,
} from '@/domain/colors';
import { families } from '@/domain/selectors';
import { useT } from '@/i18n/useT';

/** Algorithms as bar categories; their names stand vertical on a bottom axis. */
export const algoCategories = (run: Run, ids: string[] = run.algorithms): BarCategory[] =>
  ids.map((a) => ({ key: a, label: algoShort(a), color: algoColor(a), chip: algoInk(a), vertical: true }));

export const algoSeries = (ids: string[]) =>
  ids.map((a) => ({ key: a, label: algoShort(a), color: algoColor(a), chip: algoInk(a) }));

/** Legend entry for an algorithm; `label` may add text around the chip ("{chip} · variables"). */
export const algoLegendItem = (a: string, label = '', extra: Partial<LegendItem> = {}): LegendItem => ({
  label,
  color: algoColor(a),
  shape: algoShape(a),
  chip: { text: algoShort(a), color: algoInk(a) },
  ...extra,
});

export const algoLegend = (ids: string[]): LegendItem[] => ids.map((a) => algoLegendItem(a));

/** Chip fields for a chart label naming an algorithm (box plots, heatmap rows, scatter labels). */
export const algoChipLabel = (a: string) => ({ label: algoShort(a), chip: algoInk(a) });

/** Box-plot group label for an algorithm: a chip standing vertical on the bottom axis. */
export const algoGroupLabel = (a: string) => ({ ...algoChipLabel(a), vertical: true });

/** Translated helpers shared by the widgets. */
export function useLabels() {
  const i18n = useT();
  const { t } = i18n;
  return {
    ...i18n,
    noData: t('common.noData'),
    yesNo: (v: boolean | null | undefined) =>
      v === null || v === undefined ? i18n.f.na : v ? t('common.yes') : t('common.no'),
    statLabels: {
      n: t('stat.n'),
      min: t('stat.min'),
      q1: t('stat.q1'),
      median: t('stat.median'),
      q3: t('stat.q3'),
      max: t('stat.max'),
    },
    familyLegend: (run: Run): LegendItem[] =>
      families(run).map((fam) => ({
        label: '',
        color: familyColor(fam),
        shape: familyShape(fam),
        chip: { text: familyShort(fam), color: familyInk(fam) },
      })),
    familyCategories: (run: Run): BarCategory[] =>
      families(run).map((fam) => ({
        key: fam,
        label: familyShort(fam),
        color: familyColor(fam),
        chip: familyInk(fam),
      })),
  };
}
