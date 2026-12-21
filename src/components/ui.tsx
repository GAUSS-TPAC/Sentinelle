/**
 * Composants d'interface communs à tous les écrans de Racine.
 *
 * Ils portent les règles d'IHM de la charte (voir docs/SPECIFICATION_RACINE.md) pour
 * qu'aucun écran n'ait à les redire : cible d'au moins 44 px, anneau de focus commun,
 * une seule variante « primary » par écran, couleurs limitées à la palette.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Clock, Info, Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

const BUTTON_BASE =
  'inline-flex items-center justify-center gap-2 min-h-11 min-w-11 px-4 rounded-lg text-[14px] font-medium whitespace-nowrap transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  // Une seule par écran : l'action que l'utilisateur est venu faire.
  primary: 'bg-accent text-accent-ink font-semibold hover:bg-accent-hover disabled:hover:bg-accent',
  secondary: 'border border-line bg-surface text-ink hover:bg-elevated hover:text-heading',
  ghost: 'text-ink hover:bg-elevated hover:text-heading',
};

export function buttonClass(variant: ButtonVariant = 'secondary', extra = ''): string {
  return `${BUTTON_BASE} ${BUTTON_VARIANT[variant]} ${extra}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  /** Remplace l'icône par un indicateur de chargement et désactive le bouton. */
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant = 'secondary', loading = false, icon, className = '', children, disabled, type = 'button', ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, className)}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  );
}

export function Spinner({ className = 'w-4 h-4' }: { className?: string }) {
  return <Loader2 aria-hidden className={`${className} animate-spin shrink-0`} />;
}

export type AlertTone = 'info' | 'success' | 'late' | 'error';

const ALERT_STYLE: Record<AlertTone, { box: string; icon: ReactNode }> = {
  info: {
    box: 'bg-surface border-line',
    icon: <Info aria-hidden className="w-5 h-5 text-accent shrink-0" />,
  },
  success: {
    box: 'bg-accent-soft border-[color-mix(in_srgb,var(--color-accent)_30%,white)]',
    icon: <CheckCircle2 aria-hidden className="w-5 h-5 text-accent shrink-0" />,
  },
  // Ambre : réservé aux réclamations en retard. Le texte reste en encre (l'ambre n'atteint
  // pas le contraste AA) ; la couleur ne fait que doubler ce que le texte dit déjà.
  late: {
    box: 'bg-late-soft border-[color-mix(in_srgb,var(--color-late)_45%,white)] border-l-4 border-l-late',
    icon: <Clock aria-hidden className="w-5 h-5 text-late shrink-0" />,
  },
  error: {
    box: 'bg-danger-soft border-[color-mix(in_srgb,var(--color-danger)_35%,white)]',
    icon: <AlertCircle aria-hidden className="w-5 h-5 text-danger shrink-0" />,
  },
};

/**
 * Message en bandeau. Un message utile dit trois choses : ce qui s'est passé (title), ce que
 * cela implique (children) et quoi faire (action). Une erreur est annoncée tout de suite aux
 * lecteurs d'écran (role="alert"), le reste poliment (role="status").
 */
export function Alert({
  tone, title, children, action, className = '',
}: {
  tone: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const style = ALERT_STYLE[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 px-4 py-3.5 rounded-xl border ${style.box} ${className}`}
    >
      <span className="mt-px">{style.icon}</span>
      <div className="flex-1 min-w-0 text-[14px] leading-relaxed text-ink">
        {title && (
          <p className={`font-semibold ${tone === 'error' ? 'text-danger' : 'text-heading'}`}>{title}</p>
        )}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  );
}

/** Champ de saisie et liste déroulante : même hauteur que les boutons, bord à 3:1. */
export const FIELD_CLASS =
  'w-full min-h-11 px-3 rounded-lg border border-line-strong bg-surface text-ink text-[14px] placeholder:text-ink-soft disabled:opacity-50';

export const LABEL_CLASS = 'text-[13px] font-medium text-heading';

/** Pastille neutre : catégories, rôles, mentions. */
export function Tag({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-line bg-surface text-[12.5px] font-medium text-ink ${className}`}>
      {children}
    </span>
  );
}

/** Carte : la surface blanche de base de tout bloc de contenu. */
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-surface ${className}`}>{children}</section>;
}
