import { useEffect, useId, useRef, useState } from 'react';
import { Building2, ChevronDown, LogOut, UserPlus } from 'lucide-react';
import { useAuth, type MembreRole } from '@/auth/AuthProvider';
import { supabaseBrowser } from '@/lib/supabaseBrowser';
import { Alert, Button, FIELD_CLASS, LABEL_CLASS, buttonClass } from '@/components/ui';

const ROLE_LABEL: Record<MembreRole, string> = {
  proprietaire: 'Propriétaire',
  administrateur: 'Administrateur',
  membre: 'Membre',
};

/**
 * Compte et organisation. Panneau déroulant (motif « disclosure ») : Échap ou un clic à
 * l'extérieur le referment, et le focus revient alors au bouton qui l'a ouvert.
 */
export function AccountMenu() {
  const { email, organisation, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [invite, setInvite] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!organisation) return null;

  const canInvite = organisation.role === 'proprietaire' || organisation.role === 'administrateur';

  const sendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabaseBrowser) return;
    setBusy(true);
    setFeedback(null);

    const { error } = await supabaseBrowser.from('invitations').insert({
      organisation_id: organisation.id,
      email: invite.trim().toLowerCase(),
      role: 'membre',
    });

    setBusy(false);
    if (error) {
      // 23505 = violation d'unicité : une invitation est déjà en attente pour cette adresse.
      setFeedback({
        ok: false,
        message: error.code === '23505'
          ? 'Une invitation est déjà en attente pour cette adresse.'
          : `L'invitation n'a pas été enregistrée : ${error.message}`,
      });
      return;
    }

    setInvite('');
    setFeedback({
      ok: true,
      message: 'Invitation enregistrée. La personne la verra en créant son compte avec cette adresse.',
    });
  };

  return (
    <div className="relative" ref={ref}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={buttonClass('secondary', 'px-3')}
      >
        <Building2 aria-hidden className="w-4 h-4 text-ink-soft" />
        <span className="max-w-[12rem] truncate">{organisation.nom}</span>
        <ChevronDown aria-hidden className={`w-4 h-4 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] z-40 rounded-2xl border border-line bg-surface p-5 shadow-[0_12px_32px_-8px_rgba(10,63,68,0.25)]"
        >
          <div className="pb-4 border-b border-line">
            <p className="text-[15px] font-semibold text-heading truncate">{organisation.nom}</p>
            <p className="mt-0.5 text-[13px] text-ink-soft truncate">{email}</p>
            <p className="mt-2 text-[13px] text-ink">Rôle : {ROLE_LABEL[organisation.role] ?? organisation.role}</p>
          </div>

          {canInvite && (
            <form onSubmit={sendInvite} className="pt-4 pb-1 flex flex-col gap-2">
              <label htmlFor="invite-email" className={`${LABEL_CLASS} flex items-center gap-2`}>
                <UserPlus aria-hidden className="w-4 h-4" /> Inviter un collègue
              </label>
              <div className="flex gap-2">
                <input
                  id="invite-email"
                  type="email"
                  required
                  value={invite}
                  onChange={(e) => setInvite(e.target.value)}
                  placeholder="collegue@banque.cm"
                  className={`${FIELD_CLASS} flex-1 min-w-0`}
                />
                <Button type="submit" variant="primary" loading={busy}>Inviter</Button>
              </div>
              {feedback && (
                <Alert tone={feedback.ok ? 'success' : 'error'} className="mt-2 px-3 py-2.5">
                  <span className="text-[13px]">{feedback.message}</span>
                </Alert>
              )}
            </form>
          )}

          <div className="mt-4 pt-3 border-t border-line">
            <Button variant="ghost" className="w-full justify-start -mx-1" icon={<LogOut aria-hidden className="w-4 h-4" />} onClick={() => void signOut()}>
              Se déconnecter
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
