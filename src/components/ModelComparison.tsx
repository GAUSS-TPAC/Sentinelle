import { useEffect, useState } from 'react';
import { BarChart3, Download, Info, X } from 'lucide-react';
import { Button, Card, FIELD_CLASS, buttonClass } from '@/components/ui';
import { benchmarkToMarkdown, classerScores, type ModelScore } from '@/lib/modelBenchmark';
import { downloadText } from '@/lib/dataExporter';
import type { ModelInfo } from '@/lib/modelCatalog';
import type { BenchmarkProgress } from '@/hooks/useTicketWorkspace';

const TAILLES = [10, 20, 50] as const;

function pct(v: number | null): string {
  return v === null ? '—' : `${(v * 100).toFixed(0)} %`;
}

/**
 * Banc de comparaison de modèles.
 *
 * Volontairement un tableau et non un graphique : on compare deux à cinq modèles sur six
 * mesures, ce qu'un tableau rend plus lisible et plus citable qu'un diagramme. Le classement
 * se lit dans l'ordre des lignes, et le modèle recommandé porte une mention écrite — jamais
 * une couleur seule, qui exclurait une partie des lecteurs.
 */
export function ModelComparison({
  models,
  scores,
  echantillon,
  progress,
  isBenchmarking,
  nbEtiquetes,
  onRun,
  onClose,
}: {
  models: ModelInfo[];
  scores: ModelScore[] | null;
  echantillon: number;
  progress: BenchmarkProgress;
  isBenchmarking: boolean;
  nbEtiquetes: number;
  onRun: (modelIds: string[], taille: number) => void;
  onClose: () => void;
}) {
  const utilisables = models.filter((m) => m.disponible && m.model);
  const [selection, setSelection] = useState<string[]>([]);
  const [taille, setTaille] = useState<number>(10);

  /**
   * Le catalogue arrive de façon asynchrone : au premier rendu il peut être vide, et une
   * sélection calculée une seule fois à l'initialisation resterait alors vide pour toujours.
   * On coche donc tout dès que la liste devient disponible, et seulement à ce moment — pour ne
   * pas réintroduire un modèle que l'utilisateur vient de décocher.
   */
  const clefCatalogue = utilisables.map((m) => m.id).join('|');
  useEffect(() => {
    if (clefCatalogue) setSelection(clefCatalogue.split('|'));
  }, [clefCatalogue]);

  const bascule = (id: string) =>
    setSelection((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const classes = scores ? classerScores(scores) : [];
  const meilleur = classes.find((s) => s.soumises > 0 && s.exactes > 0) ?? null;
  const plafond = Math.min(taille, nbEtiquetes);

  return (
    <Card>
      <header className="flex items-center gap-3 px-6 py-4 border-b border-line">
        <div className="flex-1">
          <h2 className="text-[16px] font-semibold text-heading">Comparaison de modèles</h2>
          <p className="text-[13px] text-ink-soft">Mesure l'exactitude de chaque modèle sur vos réclamations déjà classées.</p>
        </div>
        {scores && scores.length > 0 && (
          <Button
            icon={<Download aria-hidden className="w-4 h-4" />}
            onClick={() => downloadText(benchmarkToMarkdown(scores, echantillon), 'racine_comparaison_modeles.md', 'text/markdown')}
          >
            Exporter
          </Button>
        )}
        <button type="button" onClick={onClose} aria-label="Fermer la comparaison" className={buttonClass('ghost', 'px-0')}>
          <X aria-hidden className="w-5 h-5" />
        </button>
      </header>

      <div className="px-6 py-5 flex flex-col gap-5">
        {nbEtiquetes === 0 ? (
          <p className="text-[14px] leading-relaxed text-ink-soft">
            Aucune réclamation ne porte de catégorie de référence. Pour mesurer l'exactitude d'un
            modèle, importe un fichier dont une colonne contient un classement déjà connu, et
            associe-la au champ « Catégorie déjà connue » à l'import.
          </p>
        ) : (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-[13px] font-medium text-heading">Modèles à comparer</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {utilisables.map((m) => (
                  <label key={m.id} className="flex items-start gap-3 min-h-11 px-4 py-3 rounded-lg border border-line text-[14px] text-ink cursor-pointer hover:bg-elevated">
                    <input
                      type="checkbox"
                      checked={selection.includes(m.id)}
                      onChange={() => bascule(m.id)}
                      disabled={isBenchmarking}
                      className="mt-0.5 w-4 h-4 accent-[var(--color-accent)]"
                    />
                    <span>
                      {m.label}
                      <span className="text-ink-soft"> · {m.emplacement === 'cloud' ? 'cloud' : 'sur site'}</span>
                      {m.avertissement ? (
                        <span className="flex items-start gap-1.5 text-[12.5px] text-ink mt-1">
                          <Info aria-hidden className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent" />
                          {m.avertissement}
                        </span>
                      ) : (
                        m.note && (
                          <span className="block text-[12.5px] text-ink-soft mt-1">{m.note}</span>
                        )
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex items-end gap-3 flex-wrap">
              <label className="flex flex-col gap-2">
                <span className="text-[13px] font-medium text-heading">Taille de l'échantillon</span>
                <select
                  value={taille}
                  onChange={(e) => setTaille(Number(e.target.value))}
                  disabled={isBenchmarking}
                  className={`${FIELD_CLASS} w-auto`}
                >
                  {TAILLES.map((n) => (
                    <option key={n} value={n}>
                      {n} réclamation{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </label>

              {/* Secondaire : l'action principale de l'écran reste celle du dossier (classer, rapport). */}
              <Button
                onClick={() => onRun(selection, taille)}
                disabled={selection.length === 0}
                loading={isBenchmarking}
                icon={<BarChart3 aria-hidden className="w-4 h-4" />}
              >
                Lancer la comparaison
              </Button>

              <p className="text-[13px] text-ink-soft max-w-[28rem]">
                {selection.length} modèle(s) × {plafond} réclamation(s) ={' '}
                <strong className="font-semibold">{selection.length * plafond} appels</strong>. Un
                modèle local sur ce processeur demande une trentaine de secondes par réclamation.
              </p>
            </div>

            {progress && (
              <p aria-live="polite" className="text-[13px] tabular-nums text-ink">
                {progress.model} — {progress.done}/{progress.total}
              </p>
            )}
          </>
        )}

        {classes.length > 0 && (
          <div className="overflow-x-auto border border-line rounded-xl">
            <table className="w-full text-[14px] border-collapse">
              <caption className="sr-only">
                Exactitude, disponibilité et latence des modèles comparés sur {echantillon} réclamations
              </caption>
              <thead>
                <tr className="bg-base border-b border-line">
                  {['Modèle', 'Lieu', 'Exactitude', 'Si répond', 'Replis', 'Latence méd.', '600 récl.', 'Confiance', 'Écart calib.'].map((h) => (
                    <th key={h} scope="col" className="text-left px-4 py-3 text-[12.5px] font-medium text-ink-soft whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {classes.map((s) => (
                  <tr key={s.modelId} className="border-b border-line-soft last:border-0">
                    <th scope="row" className="text-left px-4 py-3 font-medium text-heading whitespace-nowrap">
                      {s.label}
                      {meilleur?.modelId === s.modelId && (
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-accent-soft text-[12px] font-medium text-accent">
                          Meilleur
                        </span>
                      )}
                    </th>
                    <td className="px-4 py-3 text-ink-soft">{s.emplacement === 'cloud' ? 'cloud' : 'local'}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.exactes}/{s.soumises} · {pct(s.exactitude)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink-soft">{pct(s.exactitudeSiRepond)}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.replis > 0 ? <span className="font-semibold text-heading">{s.replis}</span> : <span className="text-ink-soft">0</span>}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink-soft">
                      {s.latenceMedianeMs === null ? '—' : `${(s.latenceMedianeMs / 1000).toFixed(1)} s`}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink-soft whitespace-nowrap">
                      {s.minutesPour600 === null ? '—' : `~${s.minutesPour600.toFixed(0)} min`}
                      {s.limiteParQuota && (
                        <span
                          className="ml-1.5 text-[12px] text-ink-soft"
                          title="Durée dictée par le quota de requêtes/minute, pas par la vitesse du modèle."
                        >
                          quota
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-ink-soft">{pct(s.confianceMoyenne)}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {s.ecartCalibration === null ? (
                        '—'
                      ) : (
                        /* Pas de couleur : au-delà de 20 points d'écart, une mention écrite dit
                           explicitement que le modèle se surestime. */
                        <span className={s.ecartCalibration > 0.2 ? 'font-semibold text-heading' : 'text-ink-soft'}>
                          {s.ecartCalibration > 0 ? '+' : ''}
                          {(s.ecartCalibration * 100).toFixed(0)} pts
                          {s.ecartCalibration > 0.2 && (
                            <span className="block text-[12px] font-normal">se surestime</span>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {classes.length > 0 && (
          <p className="text-[13px] text-ink-soft leading-relaxed">
            <strong className="font-semibold">Exactitude</strong> : un repli heuristique compte
            comme une erreur — le modèle n'a pas répondu.{' '}
            <strong className="font-semibold">Écart de calibration</strong> : confiance
            auto-déclarée moins exactitude observée ; positif, le modèle se surestime et sa
            confiance ne peut pas servir à décider quels dossiers faire relire.{' '}
            <strong className="font-semibold">600 récl.</strong> : marqué « quota » quand la durée
            vient du plafond de requêtes/minute et non de la vitesse du modèle — réduire la
            latence n'y changerait alors rien. La référence vient du fichier importé : elle vaut
            ce que vaut le classement manuel qui l'a produite.
          </p>
        )}
      </div>
    </Card>
  );
}
