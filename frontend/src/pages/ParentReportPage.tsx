import { useState } from 'react';
import ScoreLineChart from '../components/charts/ScoreLineChart';
import Container from '../components/layout/Container';
import Icon from '../components/Icon';
import TelegramPreview from '../components/TelegramPreview';
import TutorAvatar from '../components/TutorAvatar';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import ChoiceGroup from '../components/ui/ChoiceGroup';
import { exam } from '../config';
import { useAuth } from '../auth/context';
import ChildrenCard from '../components/ChildrenCard';
import { demoStudent, groupPrice, groupsById, regionsById } from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { useDateFormat } from '../lib/date';
import { formatPrice } from '../lib/format';
import { useGroupLabels } from '../lib/groups';
import { loadJSON, saveJSON } from '../lib/storage';

type Channel = 'telegram' | 'whatsapp';

/** Demo week shown in the report. */
const WEEK = { from: '2026-12-01', to: '2026-12-07', lessonsAttended: 2, lessonsTotal: 2 };

export default function ParentReportPage() {
  const { t } = useI18n();
  const l = useLocalize();
  const P = t.parent;
  const date = useDateFormat();
  const labels = useGroupLabels();
  const [channel, setChannel] = useState<Channel>(() =>
    loadJSON<Channel>('parentChannel', 'telegram') === 'whatsapp' ? 'whatsapp' : 'telegram',
  );
  const [contactNote, setContactNote] = useState(false);
  const { user } = useAuth();

  const s = demoStudent;
  const group = groupsById[s.groupId];
  const tutor = labels.tutor(group);
  const latest = s.results[s.results.length - 1];
  const prev = s.results[s.results.length - 2];
  const change = latest.score - prev.score;
  const changeText = `${change >= 0 ? '+' : ''}${change}`;
  const hwDone = s.homework.filter((h) => h.done).length;
  const nextLesson = s.lessons[0];

  const chooseChannel = (c: Channel) => {
    setChannel(c);
    saveJSON('parentChannel', c);
  };

  const lines = [
    fmt(P.msgTitle, { name: s.firstName, from: date.short(WEEK.from), to: date.short(WEEK.to) }),
    fmt(P.msgAttendance, { n: WEEK.lessonsAttended, total: WEEK.lessonsTotal }),
    fmt(P.msgHomework, { done: hwDone, total: s.homework.length }),
    fmt(P.msgMock, { score: latest.score, change: changeText }),
    fmt(P.msgTarget, { target: s.targetScore, left: s.targetScore - latest.score }),
    fmt(P.msgComment, { tutor: tutor.name.split(' ')[0], comment: l(s.tutorComment) }),
    P.msgLink,
  ];

  const chartData = s.results.map((r) => ({
    label: l(r.label),
    date: date.short(r.date),
    score: r.score,
  }));

  return (
    <Container className="py-8 sm:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{P.title}</h1>
      <p className="mt-2 max-w-2xl text-slate-600">{P.subtitle}</p>

      {user?.role === 'parent' && user.children && (
        <div className="mt-6 space-y-2">
          <ChildrenCard kids={user.children} />
          <p className="text-xs text-slate-500">{t.auth.demoResults}</p>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start">
        {/* Report preview */}
        <section aria-labelledby="preview" className="lg:sticky lg:top-24">
          <Card>
            <h2 id="preview" className="text-lg font-bold text-slate-900">
              {P.previewTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {fmt(P.week, { from: date.short(WEEK.from), to: date.short(WEEK.to) })} ·{' '}
              {P.settingsDay}
            </p>
            <div className="mt-4">
              <ChoiceGroup
                legend={P.channel}
                name="channel"
                value={channel}
                onChange={chooseChannel}
                options={[
                  { value: 'telegram', label: 'Telegram' },
                  { value: 'whatsapp', label: 'WhatsApp' },
                ]}
              />
            </div>
            <div className="mt-4">
              <TelegramPreview
                botName={t.results.botName}
                lines={lines}
                time="19:00"
                variant={channel}
              />
            </div>
            <p className="mt-3 text-xs text-slate-500">
              {fmt(P.reportTo, { contact: s.parent.telegram })}
            </p>
          </Card>
        </section>

        {/* Parent view */}
        <section aria-labelledby="parent-view" className="min-w-0 space-y-5">
          <h2 id="parent-view" className="text-xl font-bold text-slate-900">
            {P.viewTitle}
          </h2>

          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-slate-500">{P.student}</p>
              <p className="text-lg font-bold text-slate-900">{s.name}</p>
              <p className="text-sm text-slate-600">
                {fmt(P.gradeRegion, { grade: s.grade, region: l(regionsById[s.region].name) })}
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <TutorAvatar tutor={tutor} size="sm" />
              <div className="text-sm">
                <p className="text-xs text-slate-500">{P.group}</p>
                <p className="font-semibold text-slate-900">{labels.name(group)}</p>
                <p className="text-xs text-slate-500">
                  {labels.schedule(group)} · {tutor.name}
                </p>
              </div>
            </div>
          </Card>

          <dl className="grid grid-cols-3 gap-2 sm:gap-3">
            <Card className="p-3 sm:p-4">
              <dt className="text-xs text-slate-500 sm:text-sm">{P.latestScore}</dt>
              <dd className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {latest.score}
              </dd>
              <dd className="text-xs font-semibold text-emerald-700">
                {fmt(P.change, { change: changeText })}
              </dd>
            </Card>
            <Card className="p-3 sm:p-4">
              <dt className="text-xs text-slate-500 sm:text-sm">{P.attendance}</dt>
              <dd className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {s.attendance.attended}/{s.attendance.total}
              </dd>
              <dd className="text-xs text-slate-500">
                {Math.round((s.attendance.attended / s.attendance.total) * 100)}%
              </dd>
            </Card>
            <Card className="p-3 sm:p-4">
              <dt className="text-xs text-slate-500 sm:text-sm">{P.homework}</dt>
              <dd className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {hwDone}/{s.homework.length}
              </dd>
              <dd className="text-xs text-slate-500">
                {fmt(P.homeworkOf, { done: hwDone, total: s.homework.length })}
              </dd>
            </Card>
          </dl>

          <Card>
            <h3 className="font-bold text-slate-900">{t.dashboard.chartTitle}</h3>
            <div className="mt-3">
              <ScoreLineChart
                data={chartData}
                target={s.targetScore}
                threshold={exam.universityThreshold}
                targetLabel={fmt(t.dashboard.chartTarget, { n: s.targetScore })}
                thresholdLabel={fmt(t.dashboard.chartThreshold, { n: exam.universityThreshold })}
              />
            </div>
            <ul className="sr-only">
              {chartData.map((d) => (
                <li key={d.date}>
                  {d.date}: {d.score}
                </li>
              ))}
            </ul>
          </Card>

          <div className="grid gap-5 sm:grid-cols-2">
            <Card>
              <h3 className="font-bold text-slate-900">{P.tutorComment}</h3>
              <blockquote className="border-brand-200 mt-3 border-l-4 pl-3 text-slate-700">
                {l(s.tutorComment)}
              </blockquote>
              <p className="mt-2 text-xs text-slate-500">— {tutor.name}</p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                onClick={() => setContactNote(true)}
              >
                <Icon name="chat" className="size-4" />
                {P.contactTutor}
              </Button>
              {contactNote && (
                <p role="status" className="mt-3 text-xs text-amber-800">
                  {P.contactSent}
                </p>
              )}
            </Card>
            <Card className="space-y-4">
              <div>
                <h3 className="font-bold text-slate-900">{P.nextLesson}</h3>
                <p className="mt-1 text-sm text-slate-700">
                  {date.short(nextLesson.date)}, {nextLesson.time} · {l(nextLesson.topic)}
                </p>
              </div>
              <div className="border-t border-slate-100 pt-4">
                <h3 className="font-bold text-slate-900">{P.payment}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                  <Icon name="check" className="size-4" />
                  {fmt(P.paidUntil, { date: date.short('2027-01-05') })}
                </p>
                <p className="text-sm text-slate-600">
                  {fmt(P.nextPayment, { amount: formatPrice(groupPrice(group)) })}
                </p>
              </div>
            </Card>
          </div>
        </section>
      </div>
    </Container>
  );
}
