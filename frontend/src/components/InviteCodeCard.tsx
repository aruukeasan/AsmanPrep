import { useState } from 'react';
import { useAuth } from '../auth/context';
import { useErrorText } from '../auth/errors';
import { fmt, useI18n } from '../i18n/context';
import { localDay, useDateFormat } from '../lib/date';
import Icon from './Icon';
import Button from './ui/Button';
import Card from './ui/Card';
import Modal from './ui/Modal';

/**
 * The student's code for their parent, with a ready-made sign-up link to send.
 * A code works for 7 days; "New code" replaces it at once (the old one stops working).
 */
export default function InviteCodeCard({ code, expiresAt }: { code: string; expiresAt: string }) {
  const { t } = useI18n();
  const A = t.auth;
  const { renewInviteCode } = useAuth();
  const errorText = useErrorText();
  const date = useDateFormat();
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string>();
  const link = `${window.location.origin}/signup/parent?code=${code}`;
  // "Now" is read once when the card appears (React wants rendering to give the same result).
  const [openedAt] = useState(() => Date.now());
  const expired = new Date(expiresAt).getTime() < openedAt;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (old browser): the link is on screen to copy by hand.
    }
  };

  const renew = async () => {
    setBusy(true);
    const result = await renewInviteCode();
    setBusy(false);
    setConfirmOpen(false);
    setNote(result.ok ? A.inviteNewDone : errorText(result.errors).form);
  };

  return (
    <Card className="border-brand-200 bg-brand-50/60">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-bold text-slate-900">
            <Icon name="users" className="text-brand-700 size-5" />
            {A.inviteTitle}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-slate-600">{A.inviteText}</p>
        </div>
        <div className="sm:text-right">
          <p
            className={`font-mono text-3xl font-extrabold tracking-[0.3em] ${
              expired ? 'text-slate-400 line-through' : 'text-brand-800'
            }`}
            aria-label={`${A.inviteTitle}: ${code.split('').join(' ')}`}
          >
            {code}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {fmt(A.inviteValidUntil, { date: date.long(localDay(expiresAt)) })}
          </p>
        </div>
      </div>
      {!expired && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
          <span className="text-xs text-slate-500">{A.inviteLink}:</span>
          <code className="min-w-0 flex-1 truncate rounded-lg bg-white px-3 py-2 text-xs text-slate-700 ring-1 ring-slate-200">
            {link}
          </code>
          <Button variant="secondary" size="sm" onClick={copy} aria-live="polite">
            {copied ? A.copied : A.copy}
          </Button>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          variant={expired ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setConfirmOpen(true)}
        >
          {A.inviteNew}
        </Button>
        <p className="text-sm text-slate-600" role="status">
          {note}
        </p>
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={A.inviteNewTitle}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              {A.cancel}
            </Button>
            <Button onClick={renew} disabled={busy}>
              {A.inviteNewConfirm}
            </Button>
          </>
        }
      >
        <p className="text-slate-600">{A.inviteNewText}</p>
      </Modal>
    </Card>
  );
}
