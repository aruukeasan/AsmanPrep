import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Group } from '../data';
import { useI18n } from '../i18n/context';
import { cn } from '../lib/cn';
import { useGroupLabels } from '../lib/groups';
import Icon from './Icon';
import TutorAvatar from './TutorAvatar';
import Badge from './ui/Badge';
import Card from './ui/Card';

export default function GroupCard({
  group,
  eyebrow,
  action,
  highlight,
}: {
  group: Group;
  eyebrow?: string;
  action?: ReactNode;
  highlight?: boolean;
}) {
  const { t } = useI18n();
  const labels = useGroupLabels();
  const tutor = labels.tutor(group);
  const lowSeats = group.seatsLeft <= 2;

  return (
    <Card highlight={highlight} className="flex h-full flex-col">
      {eyebrow && (
        <p className="text-brand-700 mb-2 text-xs font-bold tracking-wide uppercase">{eyebrow}</p>
      )}
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-bold text-slate-900">{labels.name(group)}</h3>
        {group.regions && <Badge tone="brand">{t.group.regions}</Badge>}
      </div>
      <ul className="mt-3 space-y-2 text-sm text-slate-700">
        <li className="flex items-center gap-2">
          <Icon name="calendar" className="size-4 text-slate-500" />
          {labels.schedule(group)} · {t.group.online}
        </li>
        <li className="flex items-center gap-2">
          <Icon name="globe" className="size-4 text-slate-500" />
          {t.teachingLang[group.language]}
        </li>
        <li
          className={cn(
            'flex items-center gap-2 font-semibold',
            lowSeats ? 'text-rose-700' : 'text-emerald-700',
          )}
        >
          <Icon name="users" className="size-4" />
          {labels.seats(group)}
        </li>
      </ul>
      <div className="mt-3 flex gap-1" aria-hidden title={labels.seats(group)}>
        {Array.from({ length: group.capacity }, (_, i) => (
          <span
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full',
              i < group.capacity - group.seatsLeft ? 'bg-slate-300' : 'bg-brand-500',
            )}
          />
        ))}
      </div>
      <Link
        to={`/tutors/${tutor.id}`}
        className="mt-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3 hover:bg-slate-100"
      >
        <TutorAvatar tutor={tutor} size="sm" />
        <span className="min-w-0 text-sm">
          <span className="block font-semibold text-slate-900">{tutor.name}</span>
          <span className="block text-xs text-slate-500">
            {t.tutor.ortScore}: {tutor.ortScore} · ★ {tutor.rating.toFixed(1)}
          </span>
        </span>
      </Link>
      {action && <div className="mt-4 flex-1 content-end">{action}</div>}
    </Card>
  );
}
