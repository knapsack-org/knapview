import type { RunListEntry, UseCaseId } from '@/api/types';
import { useT } from '@/i18n/useT';
import { Icon, type IconName } from './Icon';

const USE_CASE_ICON: Record<UseCaseId, IconName> = { cargo_loading: 'cargo', cutting_stock: 'cutting' };

/** A run's use case as an icon tile and its name (W-10); none = muted "None" (uploads, older runs). */
export function UseCaseBadge({ id }: { id?: UseCaseId | null }) {
  const { t } = useT();
  if (!id) return <span className="text-muted-foreground">{t('w10.useCase.none')}</span>;
  return (
    <span className="text-foreground inline-flex items-center gap-2">
      <span aria-hidden="true" className="bg-secondary grid size-6 shrink-0 place-items-center rounded-md">
        <Icon name={USE_CASE_ICON[id]} size={16} />
      </span>
      {/* Wraps in a narrow cell (W-10 sets the width) rather than widening the table. */}
      <span className="leading-tight whitespace-normal">{t(`uc.${id}.label`)}</span>
    </span>
  );
}

/**
 * Where a run comes from: a server simulation, a file uploaded from this computer (its name on hover and below,
 * ADR 0022), or a showcase run anyone can read (ADR 0028).
 */
export function SourceBadge({ entry }: { entry: Pick<RunListEntry, 'source' | 'fileName'> }) {
  const { t } = useT();
  if (entry.source === 'showcase')
    return (
      <span className="text-foreground inline-flex items-center gap-1.5 whitespace-nowrap">
        <Icon name="eye" size={16} />
        {t('w10.source.showcase')}
      </span>
    );
  const upload = entry.source === 'upload';
  return (
    <span className="text-foreground inline-flex flex-col" title={entry.fileName}>
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
        <Icon name={upload ? 'fileUp' : 'server'} size={16} />
        {t(upload ? 'w10.source.upload' : 'w10.source.simulation')}
      </span>
      {upload && entry.fileName && (
        // Cut to 18 characters so the table keeps its width; the full name is the title.
        <span className="text-muted-foreground block max-w-[18ch] truncate font-mono text-xs font-normal">
          {entry.fileName}
        </span>
      )}
    </span>
  );
}
