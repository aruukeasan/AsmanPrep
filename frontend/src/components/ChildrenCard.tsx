import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/context';
import { useErrorText } from '../auth/errors';
import type { Me } from '../auth/types';
import { fmt, useI18n } from '../i18n/context';
import Button from './ui/Button';
import Card from './ui/Card';
import Input from './ui/Input';

/** A logged-in parent's children, and a form to link one more by invite code. */
export default function ChildrenCard({ kids }: { kids: NonNullable<Me['children']> }) {
  const { t } = useI18n();
  const A = t.auth;
  const { linkChild } = useAuth();
  const errorText = useErrorText();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [added, setAdded] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const result = await linkChild(code);
    setBusy(false);
    if (result.ok) {
      setCode('');
      setError(undefined);
      setAdded(true);
    } else {
      const messages = errorText(result.errors);
      setError(messages.inviteCode ?? messages.form);
      setAdded(false);
    }
  };

  return (
    <Card>
      <h2 className="font-bold text-slate-900">{A.childrenTitle}</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {kids.map((c) => (
          <li
            key={c.id}
            className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-800"
          >
            {c.name}
            {c.grade && (
              <span className="ml-1 font-normal text-slate-500">
                · {fmt(A.gradeShort, { n: c.grade })}
              </span>
            )}
          </li>
        ))}
      </ul>
      <form
        noValidate
        onSubmit={onSubmit}
        className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start"
      >
        <div className="sm:w-64">
          <Input
            label={A.addChild}
            name="inviteCode"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={8}
            className="font-mono tracking-widest uppercase"
            placeholder="K7M2QX"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            hint={A.inviteCodeHint}
            error={error}
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          className="sm:mt-7"
          disabled={busy || !code.trim()}
        >
          {A.addChildSubmit}
        </Button>
      </form>
      {added && (
        <p role="status" className="mt-3 text-sm font-semibold text-emerald-700">
          {A.childAdded}
        </p>
      )}
    </Card>
  );
}
