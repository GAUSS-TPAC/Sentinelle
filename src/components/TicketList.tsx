import { useMemo, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { Button, Tag } from '@/components/ui';
import { estEnRetard } from '@/lib/patternDetection';
import { paginate, totalPages } from '@/lib/pagination';
import type { Ticket } from '@/lib/types';

/** Onglet « toutes catégories » : valeur sentinelle, distincte de toute catégorie réelle. */
const ALL_TAB = '__toutes__';
/** Regroupe les réclamations encore sans catégorie (avant classement, ou échec). */
const UNCLASSIFIED_TAB = '__non_classees__';

export const STATUT_LABEL: Record<Ticket['statut'], string> = {
  nouveau: 'Nouvelle',
  en_cours: 'En cours',
  resolu: 'Résolue',
  en_retard: 'En retard',
};

const TH = 'text-left px-4 py-3 text-[12.5px] font-medium text-ink-soft whitespace-nowrap';

function StatusCell({ ticket }: { ticket: Ticket }) {
  if (estEnRetard(ticket)) {
    // L'ambre double le mot « En retard » : la couleur n'est jamais seule à porter l'information.
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-late-soft text-[12.5px] font-medium text-ink">
        <Clock aria-hidden className="w-3.5 h-3.5 text-late" />
        En retard
      </span>
    );
  }
  return <span className="text-[13.5px] text-ink">{STATUT_LABEL[ticket.statut] ?? ticket.statut}</span>;
}

function ConfidenceCell({ value }: { value?: number }) {
  if (value == null) return <span className="text-ink-soft" aria-label="Non renseignée">—</span>;
  const pct = Math.round(value * 100);
  return (
    <div className="flex items-center gap-2">
      <div className="w-12 h-1.5 rounded-full bg-line" aria-hidden>
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[13px] tabular-nums text-ink">{pct} %</span>
    </div>
  );
}

/**
 * Liste des réclamations : filtre par catégorie causale (onglets ARIA, flèches gauche/droite),
 * tableau paginé, état vide propre à chaque filtre.
 */
export function TicketList({ tickets }: { tickets: Ticket[] }) {
  const [activeTab, setActiveTab] = useState<string>(ALL_TAB);
  const [page, setPage] = useState(1);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Un onglet par catégorie présente, de la plus lourde à la plus légère : ce sont les
  // catégories les plus volumineuses qui intéressent d'abord le superviseur.
  const groups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of tickets) {
      const key = t.categorie_causale || UNCLASSIFIED_TAB;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => (a[0] === UNCLASSIFIED_TAB ? 1 : b[0] === UNCLASSIFIED_TAB ? -1 : b[1] - a[1]))
      .map(([categorie, count]) => ({ categorie, count }));
  }, [tickets]);

  const tabs = [{ categorie: ALL_TAB, count: tickets.length }, ...(groups.length > 1 ? groups : [])];

  // L'onglet actif peut disparaître après un nouvel import ou un nouveau classement.
  const currentTab = tabs.some((t) => t.categorie === activeTab) ? activeTab : ALL_TAB;

  const visible = useMemo(() => {
    if (currentTab === ALL_TAB) return tickets;
    if (currentTab === UNCLASSIFIED_TAB) return tickets.filter((t) => !t.categorie_causale);
    return tickets.filter((t) => t.categorie_causale === currentTab);
  }, [tickets, currentTab]);

  // La page est bornée ici plutôt que remise à 1 par effet : le nombre de pages peut baisser
  // en cours de classement, quand des réclamations quittent l'onglet affiché.
  const pageCount = totalPages(visible.length);
  const currentPage = Math.min(page, pageCount);
  const rows = useMemo(() => paginate(visible, currentPage), [visible, currentPage]);

  const select = (categorie: string) => {
    setActiveTab(categorie);
    setPage(1);
  };

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    const target =
      e.key === 'ArrowRight' ? (i + 1) % tabs.length
      : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? tabs.length - 1
      : -1;
    if (target < 0) return;
    e.preventDefault();
    select(tabs[target].categorie);
    tabRefs.current[target]?.focus();
  };

  const label = (categorie: string) =>
    categorie === ALL_TAB ? 'Toutes' : categorie === UNCLASSIFIED_TAB ? 'Non classées' : categorie;

  return (
    <div>
      {tabs.length > 1 && (
        <div
          role="tablist"
          aria-label="Filtrer par catégorie causale"
          className="flex gap-1 overflow-x-auto px-3 border-b border-line"
        >
          {tabs.map(({ categorie, count }, i) => {
            const active = categorie === currentTab;
            return (
              <button
                key={categorie}
                ref={(el) => { tabRefs.current[i] = el; }}
                role="tab"
                id={`tab-${i}`}
                aria-selected={active}
                aria-controls="ticket-panel"
                tabIndex={active ? 0 : -1}
                onClick={() => select(categorie)}
                onKeyDown={(e) => onTabKey(e, i)}
                className={`relative inline-flex items-center gap-2 min-h-12 px-3 text-[14px] whitespace-nowrap transition-colors ${
                  active
                    ? 'text-heading font-semibold after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent'
                    : 'text-ink-soft hover:text-heading'
                }`}
              >
                {label(categorie)}
                <span className={`text-[12px] tabular-nums px-1.5 py-0.5 rounded-md ${active ? 'bg-accent-soft text-accent' : 'bg-elevated text-ink-soft'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div id="ticket-panel" role={tabs.length > 1 ? 'tabpanel' : undefined} aria-labelledby={tabs.length > 1 ? `tab-${tabs.findIndex((t) => t.categorie === currentTab)}` : undefined}>
        {visible.length === 0 ? (
          <p className="px-6 py-16 text-center text-[14px] text-ink-soft">
            Aucune réclamation dans cette catégorie.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[14px] border-collapse">
              <caption className="sr-only">
                Réclamations{currentTab === ALL_TAB ? '' : ` de la catégorie ${label(currentTab)}`}, page {currentPage} sur {pageCount}
              </caption>
              <thead>
                <tr className="border-b border-line">
                  <th scope="col" className={`${TH} pl-6`}>Réclamation</th>
                  <th scope="col" className={TH}>Catégorie causale</th>
                  <th scope="col" className={TH}>Statut</th>
                  <th scope="col" className={TH}>Reçue le</th>
                  <th scope="col" className={`${TH} text-right`}>Délai</th>
                  <th scope="col" className={`${TH} pr-6`}>Confiance</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => {
                  const late = estEnRetard(t);
                  return (
                    <tr
                      key={t.id}
                      className={`border-b border-line-soft last:border-0 hover:bg-[color-mix(in_srgb,var(--color-base)_60%,white)] ${late ? 'shadow-[inset_3px_0_0_var(--color-late)]' : ''}`}
                    >
                      <td className="pl-6 pr-4 py-3.5 max-w-[28rem]">
                        <p className="line-clamp-2 text-ink" title={t.texte_brut}>{t.texte_brut}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {t.categorie_causale ? (
                          <Tag>{t.categorie_causale}</Tag>
                        ) : (
                          <span className="text-[13px] text-ink-soft">À classer</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5"><StatusCell ticket={t} /></td>
                      <td className="px-4 py-3.5 font-mono text-[12.5px] text-ink whitespace-nowrap">
                        {t.date_creation ? t.date_creation.slice(0, 10) : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right tabular-nums whitespace-nowrap text-ink">
                        {t.delai_reponse_jours != null ? `${t.delai_reponse_jours} j` : '—'}
                      </td>
                      <td className="pl-4 pr-6 py-3.5"><ConfidenceCell value={t.confiance} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pageCount > 1 && (
        <nav
          aria-label="Pagination des réclamations"
          className="flex items-center justify-between gap-3 px-6 py-3 border-t border-line"
        >
          <span className="text-[13px] text-ink-soft" aria-live="polite">
            Page {currentPage} sur {pageCount} · {visible.length} réclamations
          </span>
          <div className="flex gap-2">
            <Button onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1}>Précédente</Button>
            <Button onClick={() => setPage(currentPage + 1)} disabled={currentPage >= pageCount}>Suivante</Button>
          </div>
        </nav>
      )}
    </div>
  );
}
