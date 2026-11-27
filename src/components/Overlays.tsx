import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/**
 * Modal dialog on the native `<dialog>` (`showModal`): the browser traps focus, makes the page inert, closes on Escape
 * and puts focus back on the control that opened it. `onClose` runs for every way out.
 */
export function Modal({
  title,
  description,
  closeLabel,
  onClose,
  footer,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  closeLabel: string;
  onClose: () => void;
  footer?: ReactNode;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()} // a click on the backdrop
      // Header and footer stay; only the body scrolls when the dialog is taller than the window.
      className="bg-popover text-popover-foreground m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100vw-2rem))] flex-col rounded-lg p-0 shadow-lg backdrop:bg-black/45 open:flex"
    >
      <div className="flex shrink-0 items-start gap-3 px-6 pt-5 pb-4">
        <div className="min-w-0 flex-1 space-y-1">
          <h2 id={titleId} className="text-foreground text-xl font-semibold tracking-tight">
            {title}
          </h2>
          {description && <div className="text-muted-foreground text-sm">{description}</div>}
        </div>
        <button
          type="button"
          aria-label={closeLabel}
          onClick={() => ref.current?.close()}
          className="text-foreground hover:bg-accent inline-flex size-8 items-center justify-center rounded-md"
        >
          <Icon name="close" size={16} />
        </button>
      </div>
      {children && <div className="min-h-0 space-y-5 overflow-y-auto px-6 pb-5 text-sm">{children}</div>}
      {footer && (
        <div className="border-border flex shrink-0 flex-wrap items-center gap-3 border-t px-6 py-4">
          {footer}
        </div>
      )}
    </dialog>
  );
}

export interface RowMenuItem {
  label: string;
  icon: IconName;
  onSelect: () => void;
  disabled?: boolean;
  /** Why it is disabled, read with the item. */
  hint?: string;
  destructive?: boolean;
  /** A separator above the item. */
  separated?: boolean;
}

/**
 * "..." menu of a table row: a button and a `role="menu"` list placed with `position: fixed` under it, so the table's
 * scroll box does not clip it. Arrow keys move between items, Escape and Tab close it (focus back on the button), as
 * do a click outside and a scroll.
 */
export function RowMenu({ label, items }: { label: string; items: RowMenuItem[] }) {
  const [at, setAt] = useState<{ top: number; right: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const close = (focus = true) => {
    setAt(null);
    if (focus) button.current?.focus();
  };
  useEffect(() => {
    if (!at) return;
    menu.current?.querySelector<HTMLButtonElement>('[role="menuitem"]:not([disabled])')?.focus();
    const outside = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node) && !button.current?.contains(e.target as Node))
        setAt(null);
    };
    const away = () => setAt(null);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('scroll', away, true);
    window.addEventListener('resize', away);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', away, true);
      window.removeEventListener('resize', away);
    };
  }, [at]);
  const move = (step: number) => {
    const list = Array.from(
      menu.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])') ?? [],
    );
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(i + step + list.length) % list.length]?.focus();
  };
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={!!at}
        onClick={() => {
          if (at) return close(false);
          const r = button.current!.getBoundingClientRect();
          setAt({ top: r.bottom + 4, right: window.innerWidth - r.right });
        }}
        className="text-foreground hover:bg-accent inline-flex size-8 items-center justify-center rounded-md"
      >
        <Icon name="more" size={16} />
      </button>
      {at && (
        <div
          ref={menu}
          role="menu"
          aria-label={label}
          style={{ position: 'fixed', top: at.top, right: at.right }}
          className="border-border bg-popover z-40 w-56 rounded-lg border p-1 text-left font-normal shadow-md"
          onKeyDown={(e) => {
            const act = { ArrowDown: () => move(1), ArrowUp: () => move(-1), Escape: close, Tab: close }[
              e.key
            ];
            if (!act) return;
            e.preventDefault();
            act();
          }}
        >
          {items.map((item) => (
            <div key={item.label}>
              {item.separated && <div role="separator" className="bg-border my-1 h-px" />}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                title={item.hint}
                onClick={() => {
                  close();
                  item.onSelect();
                }}
                className={`hover:bg-muted flex w-full items-start gap-2 rounded-md px-2 py-2 text-sm disabled:pointer-events-none disabled:opacity-50 ${item.destructive ? 'text-destructive' : 'text-foreground'}`}
              >
                <Icon name={item.icon} size={16} />
                <span className="flex flex-col">
                  {item.label}
                  {item.disabled && item.hint && <span className="text-muted-foreground">{item.hint}</span>}
                </span>
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
