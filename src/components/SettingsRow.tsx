import type { ReactNode } from 'react';

/**
 * One setting: what it is on the left and its control on the right (below it on a narrow screen, and always when
 * `stacked`, for a table).
 */
export function SettingsRow({
  id,
  title,
  description,
  stacked = false,
  children,
}: {
  id: string;
  title: string;
  description: string;
  stacked?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={`grid grid-cols-1 gap-x-8 gap-y-3 px-4 py-4 md:px-5 ${stacked ? '' : 'md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:items-center'}`}
    >
      <div>
        <h2 id={id} className="text-foreground text-sm font-semibold">
          {title}
        </h2>
        <p className="text-muted-foreground mt-0.5 text-sm">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
