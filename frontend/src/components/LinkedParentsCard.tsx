import { useState } from 'react';
import { useAuth } from '../auth/context';
import { useErrorText } from '../auth/errors';
import type { Me } from '../auth/types';
import { fmt, useI18n } from '../i18n/context';
import { localDay, useDateFormat } from '../lib/date';
import Icon from './Icon';
import Button from './ui/Button';
import Card from './ui/Card';
import Modal from './ui/Modal';

type Parent = NonNullable<Me['parents']>[number];

/** Who can see the student's results. The student can remove anyone from this list. */
export default function LinkedParentsCard({ parents }: { parents: Parent[] }) {
  const { t } = useI18n();
  const A = t.auth;
  const { removeParent } = useAuth();
  const errorText = useErrorText();
  const date = useDateFormat();
  const [removing, setRemoving] = useState<Parent | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const confirmRemove = async () => {
    if (!removing) return;
    setBusy(true);
    const result = await removeParent(removing.id);
    setBusy(false);
    setRemoving(null);
    setError(result.ok ? undefined : errorText(result.errors).form);
  };

  return (
    <Card>
      <h2 className="flex items-center gap-2 font-bold text-slate-900">
        <Icon name="users" className="text-brand-700 size-5" />
        {A.parentsTitle}
      </h2>
      {parents.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">{A.parentsNone}</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100">
          {parents.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{p.name}</p>
                <p className="text-xs text-slate-500">
                  {fmt(A.parentLinkedOn, { date: date.long(localDay(p.linkedAt)) })}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setRemoving(p)}>
                {A.parentRemove}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-slate-500">{A.parentsWarning}</p>
      {error && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <Modal
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={A.parentRemoveTitle}
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              {A.cancel}
            </Button>
            <Button onClick={confirmRemove} disabled={busy}>
              {A.parentRemoveConfirm}
            </Button>
          </>
        }
      >
        <p className="text-slate-600">{fmt(A.parentRemoveText, { name: removing?.name ?? '' })}</p>
      </Modal>
    </Card>
  );
}
