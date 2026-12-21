import { useState } from 'react';
import { Building2, LogOut, MailCheck } from 'lucide-react';
import { useAuth, type PendingInvitation } from '@/auth/AuthProvider';
import { CenteredScreen } from '@/components/CenteredScreen';
import { Alert, Button, FIELD_CLASS, LABEL_CLASS } from '@/components/ui';

const PAYS_CEMAC = [
  'Cameroun', 'Gabon', 'Congo', 'Tchad', 'Centrafrique', 'Guinée équatoriale',
];

const ROLE_LABEL: Record<string, string> = {
  administrateur: 'Administrateur',
  membre: 'Membre',
};

export function OnboardingScreen() {
  const {
    email, invitations, createOrganisation, acceptInvitation, signOut, error: authError,
  } = useAuth();
  const [nom, setNom] = useState('');
  const [pays, setPays] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [localError, setError] = useState<string | null>(null);
  const error = localError ?? authError;

  // Une invitation en attente est le chemin attendu : c'est elle qui porte l'action
  // principale, et la création d'une organisation passe au second plan.
  const invited = invitations.length > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy('creation');
    try {
      await createOrganisation(nom.trim(), pays);
    } catch (err) {
      setError(err instanceof Error ? err.message : "La création de l'organisation a échoué. Réessayez dans un instant.");
    } finally {
      setBusy(null);
    }
  };

  const accept = async (invitation: PendingInvitation) => {
    setError(null);
    setBusy(invitation.id);
    try {
      await acceptInvitation(invitation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de rejoindre l'organisation. Réessayez dans un instant.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <CenteredScreen wide>
      <div className="flex items-center justify-between gap-3 mb-6 pb-5 border-b border-line">
        <span className="text-[13px] text-ink-soft truncate">Connecté en tant que <span className="text-ink font-medium">{email}</span></span>
        <Button variant="ghost" className="-mr-3" icon={<LogOut aria-hidden className="w-4 h-4" />} onClick={() => void signOut()}>
          Se déconnecter
        </Button>
      </div>

      {error && <Alert tone="error" className="mb-6">{error}</Alert>}

      {invited && (
        <section aria-labelledby="titre-invitations" className="mb-8">
          <h1 id="titre-invitations" className="text-[24px] font-semibold tracking-tight text-heading">
            {invitations.length > 1 ? 'Des invitations vous attendent' : 'Une invitation vous attend'}
          </h1>
          <p className="mt-2 mb-5 text-[14px] leading-relaxed text-ink-soft">
            Rejoignez l'organisation qui vous a invité pour accéder à son portefeuille de réclamations.
          </p>

          <ul className="flex flex-col gap-3">
            {invitations.map((inv) => (
              <li key={inv.id} className="flex items-center gap-4 px-4 py-3 rounded-xl border border-line">
                <MailCheck aria-hidden className="w-5 h-5 shrink-0 text-accent" />
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-medium text-heading truncate">{inv.organisation_nom}</p>
                  <p className="text-[13px] text-ink-soft">Rôle : {ROLE_LABEL[inv.role] ?? inv.role}</p>
                </div>
                <Button
                  variant={invitations.length === 1 ? 'primary' : 'secondary'}
                  loading={busy === inv.id}
                  disabled={busy !== null}
                  onClick={() => void accept(inv)}
                  aria-label={`Rejoindre ${inv.organisation_nom}`}
                >
                  Rejoindre
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="titre-creation" className={invited ? 'pt-8 border-t border-line' : ''}>
        {invited ? (
          <h2 id="titre-creation" className="text-[17px] font-semibold text-heading">Ou créer votre propre organisation</h2>
        ) : (
          <h1 id="titre-creation" className="text-[24px] font-semibold tracking-tight text-heading">Créez votre organisation</h1>
        )}
        <p className="mt-2 mb-6 text-[14px] leading-relaxed text-ink-soft">
          Les réclamations, points d'attention et rapports appartiennent à l'organisation : vos
          collègues invités y accèdent, et rien n'est perdu si un compte est supprimé.
        </p>

        <form onSubmit={submit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <label htmlFor="org-nom" className={LABEL_CLASS}>Nom de l'établissement</label>
            <input
              id="org-nom"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className={FIELD_CLASS}
              placeholder="Ex. Mutuelle d’épargne du Littoral"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="org-pays" className={LABEL_CLASS}>
              Pays <span className="font-normal text-ink-soft">(facultatif)</span>
            </label>
            <select id="org-pays" value={pays} onChange={(e) => setPays(e.target.value)} className={FIELD_CLASS}>
              <option value="">Non précisé</option>
              {PAYS_CEMAC.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <Button
            type="submit"
            variant={invited ? 'secondary' : 'primary'}
            className="w-full mt-1"
            loading={busy === 'creation'}
            disabled={busy !== null || nom.trim() === ''}
            icon={<Building2 aria-hidden className="w-4 h-4" />}
          >
            Créer l'organisation
          </Button>
        </form>
      </section>
    </CenteredScreen>
  );
}
