import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { buttonClass } from '@/components/ui';

export type MenuAction = {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
};

/**
 * Menu « Plus d'actions » : range les actions rares pour qu'un écran n'affiche qu'une action
 * principale. Suit le motif ARIA menu button : flèches haut/bas, Début/Fin, Échap qui
 * referme et rend le focus au bouton, clic à l'extérieur qui referme.
 */
export function MoreMenu({ actions, label = "Plus d'actions" }: { actions: MenuAction[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  const enabled = actions.map((a, i) => (a.disabled ? -1 : i)).filter((i) => i >= 0);

  useEffect(() => {
    if (!open) return;
    itemRefs.current[enabled[0]]?.focus();
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    return () => document.removeEventListener('mousedown', onPointer);
    // Le focus ne se place qu'à l'ouverture, pas à chaque rendu : `enabled` n'est pas une dépendance.
  }, [open]);

  if (actions.length === 0) return null;

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const current = enabled.indexOf(itemRefs.current.findIndex((el) => el === document.activeElement));
    const focusAt = (k: number) => itemRefs.current[enabled[(k + enabled.length) % enabled.length]]?.focus();
    if (e.key === 'ArrowDown') { e.preventDefault(); focusAt(current + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusAt(current - 1); }
    else if (e.key === 'Home') { e.preventDefault(); focusAt(0); }
    else if (e.key === 'End') { e.preventDefault(); focusAt(enabled.length - 1); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') setOpen(false);
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label}
        title={label}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true); }
        }}
        className={buttonClass('secondary', 'px-3')}
      >
        <MoreHorizontal aria-hidden className="w-5 h-5" />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          onKeyDown={onMenuKey}
          className="absolute right-0 mt-2 min-w-64 z-40 rounded-xl border border-line bg-surface p-1.5 shadow-[0_12px_32px_-8px_rgba(10,63,68,0.25)]"
        >
          {actions.map((action, i) => (
            <button
              key={action.label}
              ref={(el) => { itemRefs.current[i] = el; }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={action.disabled}
              onClick={() => { setOpen(false); action.onSelect(); }}
              className="flex w-full items-center gap-3 min-h-11 px-3 rounded-lg text-left text-[14px] text-ink hover:bg-elevated hover:text-heading focus-visible:bg-elevated disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="w-4 h-4 shrink-0 text-ink-soft [&>svg]:w-4 [&>svg]:h-4">{action.icon}</span>
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
