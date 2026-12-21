import { useCallback, useEffect, useRef, useState } from 'react';
import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { Alert, Button, FIELD_CLASS, LABEL_CLASS, Spinner, buttonClass } from '@/components/ui';
import {
  MAPPING_TARGETS,
  buildTicketsFromRows,
  guessMapping,
  type ColumnMapping,
  type TicketField,
} from '@/lib/columnMapping';
import { ACCEPTED_FILE_TYPES, readSpreadsheet, type ParsedSheet } from '@/lib/spreadsheet';
import type { Ticket } from '@/lib/types';
import { useAuth } from '@/auth/AuthProvider';
import { STATUT_LABEL } from '@/components/TicketList';

type ImportedTicket = Ticket & { categorie_attendue?: string };

export type ImportDialogProps = {
  open: boolean;
  onClose: () => void;
  onImport: (tickets: ImportedTicket[], fileName: string) => void;
};

const FOCUSABLE = 'button:not([disabled]), select:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ImportDialog({ open, onClose, onImport }: ImportDialogProps) {
  const { organisation } = useAuth();
  const [sheet, setSheet] = useState<ParsedSheet | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const reset = useCallback(() => {
    setSheet(null);
    setFile(null);
    setMapping(null);
    setError(null);
    setIsDragging(false);
  }, []);

  const close = useCallback(() => {
    reset();
    onClose();
  }, [reset, onClose]);

  // Dialogue modal : le focus y entre à l'ouverture, y reste (Tab boucle), et revient à
  // l'élément d'origine à la fermeture. Échap ferme.
  useEffect(() => {
    if (!open) return;
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        close();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const items = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      returnFocusRef.current?.focus();
    };
  }, [open, close]);

  const parse = useCallback(async (target: File, sheetName?: string) => {
    setIsParsing(true);
    setError(null);
    try {
      const parsed = await readSpreadsheet(target, sheetName);
      if (parsed.rows.length === 0) throw new Error('Le fichier ne contient aucune ligne de données.');
      setSheet(parsed);
      setFile(target);
      setMapping(guessMapping(parsed.columns));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lecture du fichier impossible');
      setSheet(null);
      setMapping(null);
    } finally {
      setIsParsing(false);
    }
  }, []);

  if (!open) return null;

  const preview = sheet && mapping ? buildTicketsFromRows(sheet.rows, mapping, organisation?.id ?? '') : null;
  const canImport = Boolean(mapping?.texte_brut) && (preview?.tickets.length ?? 0) > 0;

  return (
    // Voile assis sur l'encre des titres : sur un thème clair, un voile clair ne détacherait
    // pas le dialogue de la page derrière lui.
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8"
      style={{ backgroundColor: 'color-mix(in srgb, var(--color-heading) 45%, transparent)' }}
      onClick={close}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        aria-describedby="import-desc"
        className="w-full max-w-3xl my-auto rounded-2xl border border-line bg-surface shadow-[0_24px_64px_-16px_rgba(10,63,68,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 px-6 py-5 border-b border-line">
          <div>
            <h2 id="import-title" className="text-[20px] font-semibold tracking-tight text-heading">Importer des réclamations</h2>
            <p id="import-desc" className="mt-1 text-[14px] text-ink-soft">
              CSV, Excel (.xlsx) ou JSON. Le fichier est lu dans votre navigateur, il n'est jamais téléversé.
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Fermer"
            className={buttonClass('ghost', 'px-0 -mr-2 -mt-1')}
          >
            <X aria-hidden className="w-5 h-5" />
          </button>
        </header>

        <div className="px-6 py-6 flex flex-col gap-6">
          {error && (
            <Alert tone="error" title="Ce fichier n'a pas pu être lu">
              {error} Vérifiez qu'il s'agit bien d'un export CSV, Excel ou JSON avec une ligne d'en-têtes.
            </Alert>
          )}

          {!sheet ? (
            <button
              type="button"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) void parse(dropped);
              }}
              onClick={() => inputRef.current?.click()}
              disabled={isParsing}
              aria-describedby="import-formats"
              className={`flex flex-col items-center justify-center gap-3 py-14 rounded-2xl border-2 border-dashed transition-colors ${
                isDragging ? 'border-accent bg-accent-soft' : 'border-line-strong bg-base hover:bg-accent-soft hover:border-accent'
              }`}
            >
              {isParsing ? <Spinner className="w-7 h-7 text-accent" /> : <Upload aria-hidden className="w-7 h-7 text-accent" />}
              <span className="text-[15px] font-medium text-heading">
                {isParsing ? 'Lecture du fichier…' : 'Déposez un fichier ici ou cliquez pour parcourir'}
              </span>
              <span id="import-formats" className="text-[13px] text-ink-soft">Formats acceptés : .csv, .xlsx, .json</span>
            </button>
          ) : (
            <>
              <div className="flex items-center gap-3 flex-wrap px-4 py-3 rounded-xl bg-base">
                <FileSpreadsheet aria-hidden className="w-5 h-5 text-accent shrink-0" />
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-heading truncate">{sheet.fileName}</p>
                  <p className="text-[13px] text-ink-soft">
                    {sheet.rows.length} lignes · {sheet.columns.length} colonnes
                  </p>
                </div>

                {sheet.sheets.length > 1 && (
                  <div className="flex items-center gap-2 ml-2">
                    <label htmlFor="import-sheet" className="text-[13px] text-ink">Feuille</label>
                    <select
                      id="import-sheet"
                      value={sheet.activeSheet ?? ''}
                      onChange={(e) => file && void parse(file, e.target.value)}
                      className={`${FIELD_CLASS} w-auto`}
                    >
                      {sheet.sheets.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                )}

                <Button variant="ghost" className="ml-auto" onClick={reset}>Changer de fichier</Button>
              </div>

              <fieldset>
                <legend className="text-[16px] font-semibold text-heading">Correspondance des colonnes</legend>
                <p className="mt-1 mb-4 text-[14px] text-ink-soft">
                  Devinée à partir des en-têtes. Vérifiez-la et corrigez-la si besoin.
                </p>

                <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                  {MAPPING_TARGETS.map((target) => (
                    <div key={target.field} className="flex flex-col gap-2">
                      <label htmlFor={`map-${target.field}`} className={LABEL_CLASS}>
                        {target.label}
                        {target.required && <span className="font-normal text-ink-soft"> (obligatoire)</span>}
                      </label>
                      <select
                        id={`map-${target.field}`}
                        className={FIELD_CLASS}
                        aria-describedby={`map-${target.field}-hint`}
                        aria-invalid={target.required && !mapping?.[target.field] ? true : undefined}
                        value={mapping?.[target.field] ?? ''}
                        onChange={(e) =>
                          setMapping((m) =>
                            m ? { ...m, [target.field as TicketField]: e.target.value || null } : m,
                          )
                        }
                      >
                        <option value="">Aucune colonne</option>
                        {sheet.columns.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <span id={`map-${target.field}-hint`} className="text-[12.5px] leading-snug text-ink-soft">{target.hint}</span>
                    </div>
                  ))}
                </div>
              </fieldset>

              {!mapping?.texte_brut && (
                <Alert tone="error" title="Colonne de texte manquante">
                  Choisissez la colonne qui contient le texte de la réclamation pour continuer.
                </Alert>
              )}

              {preview && preview.tickets.length > 0 && (
                <div>
                  <h3 className="text-[16px] font-semibold text-heading">Aperçu</h3>
                  <p className="mt-1 mb-3 text-[14px] text-ink-soft">
                    {preview.tickets.length} réclamations prêtes
                    {preview.skipped > 0 && ` · ${preview.skipped} lignes ignorées (texte de réclamation vide)`}
                  </p>
                  <div className="border border-line rounded-xl overflow-hidden overflow-x-auto">
                    <table className="w-full text-[13.5px] border-collapse">
                      <caption className="sr-only">Quatre premières réclamations du fichier</caption>
                      <thead>
                        <tr className="border-b border-line bg-base">
                          <th scope="col" className="text-left px-4 py-2.5 text-[12.5px] font-medium text-ink-soft">Réclamation</th>
                          <th scope="col" className="text-left px-4 py-2.5 text-[12.5px] font-medium text-ink-soft w-32">Reçue le</th>
                          <th scope="col" className="text-left px-4 py-2.5 text-[12.5px] font-medium text-ink-soft w-28">Statut</th>
                          <th scope="col" className="text-right px-4 py-2.5 text-[12.5px] font-medium text-ink-soft w-20">Délai</th>
                        </tr>
                      </thead>
                      <tbody>
                        {preview.tickets.slice(0, 4).map((t) => (
                          <tr key={t.id} className="border-b border-line-soft last:border-0">
                            <td className="px-4 py-2.5 max-w-sm truncate text-ink" title={t.texte_brut}>{t.texte_brut}</td>
                            <td className="px-4 py-2.5 font-mono text-[12.5px] text-ink">{t.date_creation}</td>
                            <td className="px-4 py-2.5 text-ink">{STATUT_LABEL[t.statut] ?? t.statut}</td>
                            <td className="px-4 py-2.5 text-right tabular-nums text-ink">{t.delai_reponse_jours != null ? `${t.delai_reponse_jours} j` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}

          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_FILE_TYPES}
            className="hidden"
            tabIndex={-1}
            onChange={(e) => {
              const picked = e.target.files?.[0];
              if (picked) void parse(picked);
              e.target.value = '';
            }}
          />
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t border-line">
          <Button onClick={close}>Annuler</Button>
          <Button
            variant="primary"
            disabled={!canImport}
            onClick={() => {
              if (!preview || !sheet) return;
              onImport(preview.tickets, sheet.fileName);
              close();
            }}
          >
            {preview && preview.tickets.length > 0 ? `Importer ${preview.tickets.length} réclamations` : 'Importer'}
          </Button>
        </footer>
      </div>
    </div>
  );
}
