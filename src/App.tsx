import { useState, type ReactNode } from 'react';
import {
  BarChart3, Cloud, Download, FileText, FileUp, Inbox, LogOut, RotateCcw, ShieldCheck, Sparkles, Upload,
} from 'lucide-react';
import { AccountMenu } from '@/components/AccountMenu';
import { RacineBrand } from '@/components/RacineLogo';
import { AuthScreen } from '@/components/AuthScreen';
import { CenteredScreen } from '@/components/CenteredScreen';
import { ImportDialog } from '@/components/ImportDialog';
import { ModelComparison } from '@/components/ModelComparison';
import { MoreMenu, type MenuAction } from '@/components/MoreMenu';
import { OnboardingScreen } from '@/components/OnboardingScreen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { TicketList } from '@/components/TicketList';
import { Alert, Button, Card, FIELD_CLASS, Spinner } from '@/components/ui';
import { useAuth } from '@/auth/AuthProvider';
import { useTicketWorkspace } from '@/hooks/useTicketWorkspace';
import { downloadText } from '@/lib/dataExporter';
import { estEnRetard } from '@/lib/patternDetection';
import type { DetectedPattern } from '@/lib/types';

const SEVERITY_LABEL: Record<DetectedPattern['severite'], string> = {
  critique: 'Critique',
  elevee: 'Élevée',
  moyenne: 'Moyenne',
  faible: 'Faible',
};

const REPORT_FILE = 'racine_rapport_conformite.md';

/** Lien d'évitement : premier élément atteint au clavier, il saute l'en-tête. */
function SkipLink() {
  return (
    <a
      href="#contenu"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-3 focus:rounded-lg focus:bg-surface focus:text-heading focus:shadow-lg"
    >
      Aller au contenu
    </a>
  );
}

function Stat({ label, value, hint, marker }: { label: string; value: ReactNode; hint?: string; marker?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-5 py-4">
      <dt className="flex items-center gap-2 text-[13px] text-ink-soft">
        {marker}
        {label}
      </dt>
      <dd className="mt-1.5 text-[28px] leading-none font-semibold tracking-tight tabular-nums text-heading">{value}</dd>
      {hint && <dd className="mt-1.5 text-[12.5px] text-ink-soft">{hint}</dd>}
    </div>
  );
}

function PatternItem({ pattern }: { pattern: DetectedPattern }) {
  const late = pattern.type === 'conformite_cobac';
  return (
    <li className={`flex items-start gap-4 px-6 py-4 ${late ? 'shadow-[inset_3px_0_0_var(--color-late)]' : ''}`}>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] text-ink leading-relaxed">{pattern.description}</p>
        <p className="mt-1 text-[12.5px] text-ink-soft">
          {late ? 'Conformité COBAC · réclamations en retard' : `Pic de volume · ${pattern.categorie_causale}`}
        </p>
      </div>
      <span className="shrink-0 px-2.5 py-1 rounded-full border border-line text-[12.5px] font-medium text-ink">
        {SEVERITY_LABEL[pattern.severite]}
      </span>
    </li>
  );
}

function EmptyState({ onImport, onSample, isLoading }: { onImport: () => void; onSample: () => void; isLoading: boolean }) {
  return (
    <Card className="px-6 py-16 flex flex-col items-center text-center">
      <div className="w-14 h-14 rounded-2xl bg-accent-soft flex items-center justify-center">
        <Inbox aria-hidden className="w-7 h-7 text-accent" />
      </div>
      <h2 className="mt-5 text-[20px] font-semibold tracking-tight text-heading">Aucune réclamation pour l'instant</h2>
      <p className="mt-2 max-w-md text-[14px] leading-relaxed text-ink-soft">
        Importez l'export de votre outil de réclamations (CSV, Excel ou JSON). Racine classe chaque
        réclamation par cause, repère les retards COBAC et prépare le rapport de conformité.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Button variant="primary" icon={<FileUp aria-hidden className="w-4 h-4" />} onClick={onImport}>
          Importer un fichier
        </Button>
        <Button loading={isLoading} icon={<Upload aria-hidden className="w-4 h-4" />} onClick={onSample}>
          Essayer avec l'échantillon
        </Button>
      </div>
      <p className="mt-5 text-[12.5px] text-ink-soft">Le fichier est lu dans votre navigateur.</p>
    </Card>
  );
}

function Workspace() {
  const {
    tickets, patterns, provider, setProvider, isLoading, isClassifying, classifyProgress, classifyStats,
    isGeneratingReport, reportMarkdown, error, accuracy, sourceName, models, modelsForProvider,
    selectedModel, setModelId, benchmarkScores, benchmarkSample, benchmarkProgress, isBenchmarking,
    runBenchmark, loadSampleTickets, importTickets, resetWorkspace, classifyAll, generateReport,
  } = useTicketWorkspace();

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const nbEtiquetes = tickets.filter((t) => t.categorie_attendue).length;
  const nbClassees = tickets.filter((t) => t.categorie_causale).length;
  const nbRetard = tickets.filter(estEnRetard).length;
  const hasTickets = tickets.length > 0;
  const busy = isClassifying || isGeneratingReport || isBenchmarking;

  /**
   * Un classement complet peut représenter une heure de traitement sous le palier gratuit :
   * on ne le jette pas sur un clic malencontreux.
   */
  const handleReset = () => {
    if (hasTickets && !window.confirm(
      `Vider l'écran ? Les ${tickets.length} réclamations affichées, leur classement et le rapport seront retirés de l'écran. Le portefeuille enregistré n'est pas supprimé.`,
    )) return;
    resetWorkspace();
    setIsImportOpen(false);
    setIsCompareOpen(false);
  };

  const downloadReport = () => {
    if (reportMarkdown) downloadText(reportMarkdown, REPORT_FILE, 'text/markdown;charset=utf-8');
  };

  /**
   * Une seule action principale, qui suit l'avancement du dossier :
   * importer → classer → générer le rapport → le télécharger.
   */
  const primary: { label: string; icon: ReactNode; onClick: () => void; loading?: boolean } | null =
    !hasTickets ? null
    : nbClassees < tickets.length || isClassifying ? {
      label: isClassifying ? `Classement ${classifyProgress.done}/${classifyProgress.total}` : 'Classer les réclamations',
      icon: <Sparkles aria-hidden className="w-4 h-4" />,
      onClick: () => void classifyAll(),
      loading: isClassifying,
    }
    : !reportMarkdown || isGeneratingReport ? {
      label: isGeneratingReport ? 'Génération du rapport…' : 'Générer le rapport COBAC',
      icon: <FileText aria-hidden className="w-4 h-4" />,
      onClick: () => void generateReport(),
      loading: isGeneratingReport,
    }
    : { label: 'Télécharger le rapport', icon: <Download aria-hidden className="w-4 h-4" />, onClick: downloadReport };

  const moreActions: MenuAction[] = hasTickets ? [
    ...(nbClassees === tickets.length ? [{
      label: 'Classer à nouveau', icon: <Sparkles />, onSelect: () => void classifyAll(), disabled: busy,
    }] : []),
    ...(reportMarkdown ? [{
      label: 'Régénérer le rapport', icon: <FileText />, onSelect: () => void generateReport(), disabled: busy,
    }] : []),
    {
      label: isCompareOpen ? 'Masquer la comparaison de modèles' : 'Comparer les modèles',
      icon: <BarChart3 />, onSelect: () => setIsCompareOpen((v) => !v),
    },
    { label: "Charger l'échantillon", icon: <Upload />, onSelect: () => void loadSampleTickets(), disabled: busy || isLoading },
    { label: "Vider l'écran", icon: <RotateCcw />, onSelect: handleReset, disabled: busy },
  ] : [];

  const failed = classifyStats && classifyStats.echecs > 0;
  const fallback = classifyStats && classifyStats.fallback > 0;
  const cleanRun = classifyStats && !failed && !fallback && classifyStats.total > 0;

  return (
    <div className="min-h-screen bg-base text-ink font-sans">
      <SkipLink />

      {/* ===== En-tête : marque, moteur d'analyse, compte ===== */}
      <header className="bg-surface border-b border-line">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 lg:px-10 py-3">
          <RacineBrand subtitle="Réclamations · zone CEMAC" />

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2" role="group" aria-label="Moteur d'analyse">
              <SegmentedControl
                label="Hébergement de l'IA"
                value={provider}
                onValueChange={(v) => setProvider(v as 'gemini' | 'selfhosted')}
                options={[
                  {
                    value: 'gemini',
                    ariaLabel: 'Cloud, Gemini',
                    label: (<><Cloud aria-hidden className="w-4 h-4" />Cloud</>),
                  },
                  {
                    value: 'selfhosted',
                    ariaLabel: 'Sur vos serveurs, Ollama',
                    label: (<><ShieldCheck aria-hidden className="w-4 h-4" />Sur site</>),
                  },
                ]}
              />
              {/* <select> natif : clavier, lecteur d'écran et mobile acquis sans code. */}
              {modelsForProvider.length > 0 && (
                <label className="flex items-center">
                  <span className="sr-only">Modèle d'IA</span>
                  <select
                    value={selectedModel?.id ?? ''}
                    onChange={(e) => setModelId(e.target.value)}
                    disabled={isClassifying || isBenchmarking}
                    className={`${FIELD_CLASS} w-auto max-w-[15rem] border-line`}
                    title={selectedModel?.avertissement ?? selectedModel?.note ?? undefined}
                  >
                    {modelsForProvider.map((m) => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <AccountMenu />
          </div>
        </div>
      </header>

      <main id="contenu" tabIndex={-1} className="max-w-[1280px] mx-auto px-6 lg:px-10 py-10 flex flex-col gap-8 outline-none">
        {/* ===== Titre de page et action principale ===== */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-[30px] leading-tight font-semibold tracking-tight text-heading">Réclamations</h1>
            <p className="mt-1.5 text-[14px] text-ink-soft truncate max-w-[40rem]" title={sourceName ?? undefined}>
              {hasTickets
                ? `${sourceName ?? 'Portefeuille'} · ${tickets.length} réclamations`
                : 'Classez vos réclamations par cause et suivez les délais COBAC.'}
            </p>
          </div>
          {hasTickets && (
            <div className="flex items-center gap-3">
              <Button icon={<FileUp aria-hidden className="w-4 h-4" />} onClick={() => setIsImportOpen(true)} disabled={busy}>
                Importer
              </Button>
              <MoreMenu actions={moreActions} />
              {primary && (
                <Button variant="primary" icon={primary.icon} loading={primary.loading} onClick={primary.onClick}>
                  {primary.label}
                </Button>
              )}
            </div>
          )}
        </div>

        {/* ===== Messages ===== */}
        {(error || failed || fallback || cleanRun) && (
          <div className="flex flex-col gap-3" aria-live="polite">
            {error && (
              <Alert tone="error" title="L'opération n'a pas abouti">
                {error}
              </Alert>
            )}
            {failed && (
              <Alert
                tone="error"
                title={`${classifyStats.echecs} réclamations sur ${classifyStats.total} n'ont pas pu être classées`}
                action={<Button onClick={() => void classifyAll()} disabled={busy}>Relancer</Button>}
              >
                L'appel au serveur d'analyse a échoué ; leur classement n'a pas changé.
                {classifyStats.reason && (
                  <span className="block mt-1 font-mono text-[12px] text-ink-soft">{classifyStats.reason.slice(0, 200)}</span>
                )}
              </Alert>
            )}
            {fallback && (
              <Alert
                tone="info"
                title={`${classifyStats.fallback} réclamations sur ${classifyStats.total} classées par mots-clés`}
                action={<Button onClick={() => void classifyAll()} disabled={busy}>Reclasser</Button>}
              >
                L'IA n'a pas répondu pour elles : ce classement est approximatif. Reclassez-les avant
                de produire un rapport de conformité.
                {!failed && classifyStats.reason && (
                  <span className="block mt-1 font-mono text-[12px] text-ink-soft">{classifyStats.reason.slice(0, 200)}</span>
                )}
              </Alert>
            )}
            {cleanRun && (
              <Alert tone="success" title={`${classifyStats.total} réclamations classées par l'IA`}>
                Aucune n'a eu besoin du classement de secours par mots-clés.
              </Alert>
            )}
          </div>
        )}

        {!hasTickets ? (
          <EmptyState onImport={() => setIsImportOpen(true)} onSample={() => void loadSampleTickets()} isLoading={isLoading} />
        ) : (
          <>
            {/* ===== Indicateurs ===== */}
            <dl className="grid gap-4 grid-cols-2 lg:grid-cols-4">
              <Stat label="Réclamations" value={tickets.length} />
              <Stat
                label="Classées"
                value={nbClassees}
                hint={nbClassees === tickets.length ? 'Toutes classées' : `${tickets.length - nbClassees} à classer`}
              />
              <Stat
                label="En retard"
                value={nbRetard}
                hint="Plus de 45 jours sans réponse"
                marker={nbRetard > 0 ? <span aria-hidden className="w-2 h-2 rounded-full bg-late" /> : undefined}
              />
              <Stat
                label="Précision vs référence"
                value={accuracy ? `${(accuracy.ratio * 100).toFixed(0)} %` : '—'}
                hint={accuracy ? `${accuracy.correct} sur ${accuracy.total} conformes` : 'Aucune catégorie de référence'}
              />
            </dl>

            {/* ===== Points d'attention ===== */}
            {patterns.length > 0 && (
              <Card>
                <h2 className="px-6 pt-5 pb-3 text-[16px] font-semibold text-heading">Points d'attention</h2>
                <ul className="divide-y divide-line-soft border-t border-line-soft">
                  {patterns.map((p) => <PatternItem key={p.id} pattern={p} />)}
                </ul>
              </Card>
            )}

            {isCompareOpen && (
              <ModelComparison
                models={models}
                scores={benchmarkScores}
                echantillon={benchmarkSample}
                progress={benchmarkProgress}
                isBenchmarking={isBenchmarking}
                nbEtiquetes={nbEtiquetes}
                onRun={runBenchmark}
                onClose={() => setIsCompareOpen(false)}
              />
            )}

            {/* ===== Réclamations ===== */}
            <Card className="overflow-hidden">
              {isClassifying && classifyProgress.total > 0 && (
                <div
                  role="progressbar"
                  aria-label="Classement en cours"
                  aria-valuemin={0}
                  aria-valuemax={classifyProgress.total}
                  aria-valuenow={classifyProgress.done}
                  className="h-1 bg-accent-soft"
                >
                  <div
                    className="h-full bg-accent transition-[width] duration-300"
                    style={{ width: `${(classifyProgress.done / classifyProgress.total) * 100}%` }}
                  />
                </div>
              )}
              <TicketList key={sourceName ?? 'portefeuille'} tickets={tickets} />
            </Card>

            {/* ===== Rapport ===== */}
            {reportMarkdown && (
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-line">
                  <div>
                    <h2 className="text-[16px] font-semibold text-heading">Rapport de conformité COBAC</h2>
                    <p className="text-[13px] text-ink-soft">Règlement R-2020/06 · format Markdown</p>
                  </div>
                  {/* Le téléchargement est déjà l'action principale de l'écran : ici, rappel secondaire. */}
                  <Button icon={<Download aria-hidden className="w-4 h-4" />} onClick={downloadReport}>
                    Télécharger
                  </Button>
                </div>
                <pre className="px-6 py-5 text-[12.5px] leading-relaxed whitespace-pre-wrap text-ink max-h-[28rem] overflow-auto font-mono" tabIndex={0} aria-label="Aperçu du rapport">
                  {reportMarkdown}
                </pre>
              </Card>
            )}
          </>
        )}
      </main>

      <ImportDialog
        open={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImport={(imported, fileName) => importTickets(imported, fileName)}
      />
    </div>
  );
}

/**
 * L'organisation n'a pas pu être lue. On n'affiche surtout pas l'onboarding : il proposerait
 * « Créez votre organisation » à un membre existant, sur une simple coupure réseau.
 */
function OrganisationUnavailable() {
  const { organisationError, refreshOrganisation, signOut } = useAuth();
  const [busy, setBusy] = useState(false);

  const retry = async () => {
    setBusy(true);
    await refreshOrganisation();
    setBusy(false);
  };

  return (
    <CenteredScreen>
      <h1 className="text-[24px] font-semibold tracking-tight text-heading">Organisation indisponible</h1>
      <p className="mt-2 mb-6 text-[14px] text-ink-soft">
        Vous êtes bien connecté, mais votre organisation n'a pas pu être chargée. Vérifiez votre
        connexion puis réessayez.
      </p>
      <Alert tone="error" className="mb-6">{organisationError}</Alert>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" loading={busy} icon={<RotateCcw aria-hidden className="w-4 h-4" />} onClick={() => void retry()}>
          Réessayer
        </Button>
        <Button variant="ghost" icon={<LogOut aria-hidden className="w-4 h-4" />} onClick={() => void signOut()}>
          Se déconnecter
        </Button>
      </div>
    </CenteredScreen>
  );
}

export default function App() {
  const { configured, loading, session, organisation, organisationError, passwordRecovery } = useAuth();

  // Sans Supabase configuré, la démo locale reste utilisable sans compte.
  if (!configured) return <Workspace />;

  if (loading) {
    return (
      <div className="min-h-screen bg-base flex items-center justify-center" role="status">
        <Spinner className="w-6 h-6 text-accent" />
        <span className="sr-only">Chargement de Racine…</span>
      </div>
    );
  }

  if (!session || passwordRecovery) return <AuthScreen />;
  if (!organisation) return organisationError ? <OrganisationUnavailable /> : <OnboardingScreen />;
  return <Workspace />;
}
