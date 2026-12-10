import { Link } from 'react-router-dom';
import type { Tutor } from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import Badge from './ui/Badge';
import Card from './ui/Card';
import Icon from './Icon';
import TutorAvatar from './TutorAvatar';

export default function TutorCard({ tutor }: { tutor: Tutor }) {
  const { t } = useI18n();
  const l = useLocalize();
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start gap-4">
        <TutorAvatar tutor={tutor} />
        <div className="min-w-0">
          <h3 className="font-bold text-slate-900">{tutor.name}</h3>
          <p className="mt-0.5 text-sm text-slate-500">{l(tutor.city)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="brand">
              {t.tutor.ortScore}: {tutor.ortScore}
            </Badge>
            <Badge>
              <Icon name="star" className="size-3.5 fill-amber-400 text-amber-400" />
              {tutor.rating.toFixed(1)}
            </Badge>
          </div>
        </div>
      </div>
      <p className="mt-4 flex-1 text-sm text-slate-700">{l(tutor.headline)}</p>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-slate-500">{t.tutor.teaches}</dt>
          <dd className="font-semibold text-slate-800">
            {tutor.languages.map((lang) => t.teachingLang[lang]).join(', ')}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">{t.subjects[tutor.subjects[0]]}</dt>
          <dd className="font-semibold text-emerald-700">
            {fmt(t.tutor.avgGain, { n: tutor.avgGain })}
          </dd>
        </div>
      </dl>
      <Link
        to={`/tutors/${tutor.id}`}
        className="text-brand-700 hover:text-brand-800 mt-4 inline-flex items-center gap-1 text-sm font-semibold"
      >
        {t.tutor.profile}
        <Icon name="arrowRight" className="size-4" />
        <span className="sr-only">: {tutor.name}</span>
      </Link>
    </Card>
  );
}
