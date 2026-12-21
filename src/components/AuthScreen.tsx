import { useState } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import type { OAuthProvider } from '@/lib/supabaseBrowser';
import { CenteredScreen } from '@/components/CenteredScreen';
import { Alert, Button, FIELD_CLASS, LABEL_CLASS } from '@/components/ui';

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.91c1.7-1.57 2.69-3.88 2.69-6.62Z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.96v2.33A9 9 0 0 0 9 18Z" />
      <path fill="#FBBC05" d="M3.96 10.71a5.4 5.4 0 0 1 0-3.42V4.96H.96a9 9 0 0 0 0 8.08l3-2.33Z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.96l3 2.33C4.67 5.16 6.66 3.58 9 3.58Z" />
    </svg>
  );
}

function MicrosoftMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#F25022" d="M0 0h8.5v8.5H0z" />
      <path fill="#7FBA00" d="M9.5 0H18v8.5H9.5z" />
      <path fill="#00A4EF" d="M0 9.5h8.5V18H0z" />
      <path fill="#FFB900" d="M9.5 9.5H18V18H9.5z" />
    </svg>
  );
}

type Mode = 'connexion' | 'inscription' | 'oubli' | 'nouveau';

const COPY: Record<Mode, { title: string; intro: string; action: string }> = {
  connexion: {
    title: 'Connexion',
    intro: 'Accédez au portefeuille de réclamations de votre établissement.',
    action: 'Se connecter',
  },
  inscription: {
    title: 'Créer un compte',
    intro: "Créez votre compte, puis votre organisation, ou rejoignez celle qui vous a invité.",
    action: 'Créer le compte',
  },
  oubli: {
    title: 'Mot de passe oublié',
    intro: 'Indiquez votre adresse : vous recevrez un lien pour choisir un nouveau mot de passe.',
    action: 'Envoyer le lien',
  },
  nouveau: {
    title: 'Nouveau mot de passe',
    intro: "Choisissez le mot de passe qui remplacera l'ancien.",
    action: 'Enregistrer le mot de passe',
  },
};

export function AuthScreen() {
  const {
    signInWithPassword, signUpWithPassword, signInWithOAuth, requestPasswordReset,
    updatePassword, passwordRecovery, oauthProviders, error: authError, clearError,
  } = useAuth();
  const [chosenMode, setMode] = useState<Exclude<Mode, 'nouveau'>>('connexion');
  // Le retour d'un lien de réinitialisation impose le choix d'un nouveau mot de passe.
  const mode: Mode = passwordRecovery ? 'nouveau' : chosenMode;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [localError, setError] = useState<string | null>(null);
  // `authError` porte ce que Supabase a renvoyé dans l'URL (échec OAuth, lien expiré).
  const error = localError ?? authError;
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: Exclude<Mode, 'nouveau'>) => {
    setMode(next);
    setError(null);
    clearError();
    setNotice(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    clearError();
    setNotice(null);
    setBusy('email');
    try {
      if (mode === 'connexion') {
        await signInWithPassword(email.trim(), password);
      } else if (mode === 'oubli') {
        await requestPasswordReset(email.trim());
        setNotice(`Si un compte existe pour ${email.trim()}, un lien de réinitialisation vient d'y être envoyé.`);
      } else if (mode === 'nouveau') {
        await updatePassword(password);
      } else {
        const { needsConfirmation } = await signUpWithPassword(email.trim(), password);
        if (needsConfirmation) {
          // Formulation conditionnelle : pour une adresse déjà inscrite, Supabase répond comme
          // pour une création (il ne révèle pas quels comptes existent) mais n'envoie rien.
          setNotice(
            `Si ${email.trim()} n'a pas encore de compte, un lien de confirmation vient d'y être envoyé : ouvrez-le pour activer l'accès. Si vous avez déjà un compte, connectez-vous ou utilisez « Mot de passe oublié ».`,
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'La connexion a échoué. Vérifiez votre adresse et votre mot de passe.');
    } finally {
      setBusy(null);
    }
  };

  const oauth = async (provider: OAuthProvider) => {
    setError(null);
    clearError();
    setBusy(provider);
    try {
      await signInWithOAuth(provider);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'La connexion a échoué. Réessayez dans un instant.');
      setBusy(null);
    }
  };

  const withPassword = mode !== 'oubli';
  const withProviders = (mode === 'connexion' || mode === 'inscription') && oauthProviders.length > 0;
  const copy = COPY[mode];

  return (
    <CenteredScreen>
      <h1 className="text-[24px] font-semibold tracking-tight text-heading">{copy.title}</h1>
      <p className="mt-2 mb-7 text-[14px] leading-relaxed text-ink-soft">{copy.intro}</p>

      {error && <Alert tone="error" className="mb-5">{error}</Alert>}
      {notice && <Alert tone="success" className="mb-5">{notice}</Alert>}

      {withProviders && (
        <>
          <div className="flex flex-col gap-3">
            {oauthProviders.includes('google') && (
              <Button className="w-full" loading={busy === 'google'} disabled={busy !== null} icon={<GoogleMark />} onClick={() => void oauth('google')}>
                Continuer avec Google
              </Button>
            )}
            {oauthProviders.includes('azure') && (
              <Button className="w-full" loading={busy === 'azure'} disabled={busy !== null} icon={<MicrosoftMark />} onClick={() => void oauth('azure')}>
                Continuer avec Microsoft
              </Button>
            )}
          </div>
          <div className="flex items-center gap-3 my-6" aria-hidden>
            <span className="h-px flex-1 bg-line" />
            <span className="text-[12.5px] text-ink-soft">ou</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      <form onSubmit={submit} className="flex flex-col gap-5">
        {mode !== 'nouveau' && (
          <div className="flex flex-col gap-2">
            <label htmlFor="auth-email" className={LABEL_CLASS}>Adresse e-mail professionnelle</label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={FIELD_CLASS}
              placeholder="prenom.nom@banque.cm"
            />
          </div>
        )}

        {withPassword && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="auth-password" className={LABEL_CLASS}>
                {mode === 'nouveau' ? 'Nouveau mot de passe' : 'Mot de passe'}
              </label>
              {mode === 'connexion' && (
                <button
                  type="button"
                  onClick={() => switchMode('oubli')}
                  className="min-h-11 -my-3 px-1 text-[13px] font-medium text-accent hover:text-accent-hover underline-offset-4 hover:underline"
                >
                  Mot de passe oublié ?
                </button>
              )}
            </div>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'connexion' ? 'current-password' : 'new-password'}
              aria-describedby={mode === 'connexion' ? undefined : 'auth-password-hint'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={FIELD_CLASS}
            />
            {mode !== 'connexion' && (
              <p id="auth-password-hint" className="text-[12.5px] text-ink-soft">6 caractères minimum.</p>
            )}
          </div>
        )}

        <Button type="submit" variant="primary" className="w-full mt-1" loading={busy === 'email'} disabled={busy !== null}>
          {copy.action}
        </Button>
      </form>

      {mode !== 'nouveau' && (
        <p className="mt-6 text-center text-[14px] text-ink-soft">
          {mode === 'connexion' ? 'Pas encore de compte ?' : 'Déjà un compte ?'}{' '}
          <button
            type="button"
            onClick={() => switchMode(mode === 'connexion' ? 'inscription' : 'connexion')}
            className="min-h-11 px-1 font-medium text-accent hover:text-accent-hover underline-offset-4 hover:underline"
          >
            {mode === 'connexion' ? 'Créer un compte' : 'Se connecter'}
          </button>
        </p>
      )}
    </CenteredScreen>
  );
}
