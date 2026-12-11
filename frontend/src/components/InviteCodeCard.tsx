import { useState } from 'react';
import { useI18n } from '../i18n/context';
import Icon from './Icon';
import Button from './ui/Button';
import Card from './ui/Card';

/** The student's code for their parent, with a ready-made sign-up link to send. */
export default function InviteCodeCard({ code }: { code: string }) {
  const { t } = useI18n();
  const A = t.auth;
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/signup/parent?code=${code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (old browser): the link is on screen to copy by hand.
    }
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
        <p
          className="text-brand-800 font-mono text-3xl font-extrabold tracking-[0.3em]"
          aria-label={`${A.inviteTitle}: ${code.split('').join(' ')}`}
        >
          {code}
        </p>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <span className="text-xs text-slate-500">{A.inviteLink}:</span>
        <code className="min-w-0 flex-1 truncate rounded-lg bg-white px-3 py-2 text-xs text-slate-700 ring-1 ring-slate-200">
          {link}
        </code>
        <Button variant="secondary" size="sm" onClick={copy} aria-live="polite">
          {copied ? A.copied : A.copy}
        </Button>
      </div>
    </Card>
  );
}
