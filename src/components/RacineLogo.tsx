type RacineLogoProps = {
  /** Côté du carré, en pixels. */
  size?: number;
  /** Couleur du trait : hérite de la couleur du texte parent (currentColor). */
  className?: string;
  /**
   * Nom accessible. À omettre quand le mot « Racine » est déjà écrit à côté du logo : il est
   * alors décoratif, et un lecteur d'écran n'annonce pas deux fois le nom du produit.
   */
  label?: string;
};

/**
 * Marque Racine : un R d'un seul trait, une seule couleur (currentColor).
 * Le tracé est celui de la charte, sans retouche. Pour les très petites tailles (favicon,
 * icône d'appli), public/favicon.svg en donne une version au trait épaissi.
 */
export function RacineLogo({ size = 32, className = '', label }: RacineLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={className}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <polyline
        points="68,166 68,34 132,34 154,70 132,106 88,106"
        fill="none"
        stroke="currentColor"
        strokeWidth={14}
        strokeLinecap="butt"
        strokeLinejoin="miter"
      />
      <line x1="108" y1="106" x2="152" y2="166" stroke="currentColor" strokeWidth={14} />
    </svg>
  );
}

/** Logo et nom du produit, tels qu'ils apparaissent en tête de chaque écran. */
export function RacineBrand({ subtitle }: { subtitle?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <RacineLogo size={30} className="text-accent shrink-0" />
      <div className="leading-tight">
        <div className="text-[17px] font-semibold tracking-tight text-heading">Racine</div>
        {subtitle && <div className="text-[12px] text-ink-soft">{subtitle}</div>}
      </div>
    </div>
  );
}

export default RacineLogo;
