import { useState, type ReactNode } from 'react';
import ScoreLineChart from '../components/charts/ScoreLineChart';
import Container from '../components/layout/Container';
import Icon, { type IconName } from '../components/Icon';
import InviteCodeCard from '../components/InviteCodeCard';
import PracticeModal from '../components/PracticeModal';
import { useAuth } from '../auth/context';
import { useContent } from '../content/context';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import { exam } from '../config';
import {
  DEMO_TODAY,
  demoStudent,
  groupsById,
  ORT_DATE,
  sections,
  topics,
  type TeachingLang,
  type TopicId,
} from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { cn } from '../lib/cn';
import { parseDate, useDateFormat } from '../lib/date';
import { useGroupLabels } from '../lib/groups';
import { useApp } from '../state/context';

function Kpi({
  icon,
  label,
  value,
  sub,
  tone = 'brand',
}: {
  icon: IconName;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  tone?: 'brand' | 'amber';
}) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <span
          className={cn(
            'flex size-8 items-center justify-center rounded-lg',
            tone === 'amber' ? 'bg-amber-100 text-amber-700' : 'bg-brand-100 text-brand-700',
          )}
        >
          <Icon name={icon} className="size-4" />
        </span>
        {label}
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </Card>
  );
}

export default function DashboardPage() {
  const { t, lang } = useI18n();
  const l = useLocalize();
  const D = t.dashboard;
  const date = useDateFormat();
  const groupLabels = useGroupLabels();
  const { state } = useApp();
  const { user } = useAuth();
  // The dashboard shows the demo student; practice questions come from the server.
  const { questions } = useContent();
  const [practiceTopic, setPracticeTopic] = useState<TopicId | null>(null);
  const [joinOpen, setJoinOpen] = useState(false);

  const s = demoStudent;
  const firstName = state.profile?.name.split(' ')[0] ?? s.firstName;
  const contentLang: TeachingLang = state.profile?.testLanguage ?? lang;
  const results = s.results;
  const latest = results[results.length - 1];
  const prev = results[results.length - 2];
  const first = results[0];
  const gain = latest.score - prev.score;
  const toTarget = Math.max(0, s.targetScore - latest.score);
  const progressPct = Math.round(
    ((latest.score - first.score) / (s.targetScore - first.score)) * 100,
  );
  const daysLeft = Math.round(
    (parseDate(ORT_DATE).getTime() - parseDate(DEMO_TODAY).getTime()) / 86400000,
  );
  const group = groupsById[s.groupId];
  const nextLesson = s.lessons[0];

  const chartData = results.map((r) => ({
    label: l(r.label),
    date: date.short(r.date),
    score: r.score,
  }));
  const topicQuestionCount = (id: TopicId) => questions.filter((q) => q.topic === id).length;

  return (
    <Container className="py-8 sm:py-10">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            {fmt(D.greeting, { name: firstName })}
          </h1>
          <p className="mt-1 text-slate-600">{fmt(D.subtitle, { days: daysLeft })}</p>
        </div>
        <div className="flex items-center gap-3 self-start rounded-2xl bg-amber-50 px-4 py-2.5 ring-1 ring-amber-200 sm:self-auto">
          <Icon name="flame" className="size-6 text-amber-500" />
          <div>
            <p className="text-sm font-bold text-amber-900">{fmt(D.streak, { n: s.streakDays })}</p>
            <p className="text-xs text-amber-800">{D.streakHint}</p>
          </div>
        </div>
      </div>
      <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <Icon name="info" className="size-3.5" />
        {D.demoNote}
      </p>

      {user?.student && (
        <div className="mt-6">
          <InviteCodeCard code={user.student.inviteCode} />
        </div>
      )}

      {/* KPIs */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon="chart"
          label={D.latestScore}
          value={latest.score}
          sub={
            <span className="font-semibold text-emerald-700">
              +{gain} {D.sincePrev}
            </span>
          }
        />
        <Kpi
          icon="target"
          label={D.target}
          value={s.targetScore}
          sub={fmt(D.toTarget, { n: toTarget })}
        />
        <Kpi
          icon="users"
          label={D.attendance}
          value={`${Math.round((s.attendance.attended / s.attendance.total) * 100)}%`}
          sub={fmt(D.lessonsOf, { n: s.attendance.attended, total: s.attendance.total })}
        />
        <Kpi
          icon="book"
          tone="amber"
          label={D.homeworkTitle}
          value={`${s.homework.filter((h) => h.done).length}/${s.homework.length}`}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        {/* Chart + progress */}
        <Card>
          <h2 className="text-lg font-bold text-slate-900">{D.chartTitle}</h2>
          <p className="text-xs text-slate-500">{D.chartCaption}</p>
          <div className="mt-4">
            <ScoreLineChart
              data={chartData}
              target={s.targetScore}
              threshold={exam.universityThreshold}
              targetLabel={fmt(D.chartTarget, { n: s.targetScore })}
              thresholdLabel={fmt(D.chartThreshold, { n: exam.universityThreshold })}
            />
          </div>
          <div className="sr-only">
            <table>
              <caption>{D.chartTitle}</caption>
              <thead>
                <tr>
                  <th>{D.tableDate}</th>
                  <th>{D.tableTest}</th>
                  <th>{D.tableScore}</th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((d) => (
                  <tr key={d.date}>
                    <td>{d.date}</td>
                    <td>{d.label}</td>
                    <td>{d.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-5 border-t border-slate-100 pt-5">
            <p className="text-sm font-semibold text-slate-900">{D.progressTitle}</p>
            <ProgressBar
              value={progressPct}
              className="mt-2"
              label={fmt(D.progressText, {
                from: first.score,
                to: s.targetScore,
                pct: progressPct,
              })}
            />
          </div>
        </Card>

        {/* Lessons */}
        <Card>
          <h2 className="text-lg font-bold text-slate-900">{D.lessonsTitle}</h2>
          <p className="text-xs text-slate-500">
            {groupLabels.name(group)} · {groupLabels.tutor(group).name}
          </p>
          <div className="bg-brand-800 mt-4 rounded-2xl p-4 text-white">
            <p className="text-brand-200 text-xs">
              {date.short(nextLesson.date)} · {nextLesson.time}
            </p>
            <p className="mt-1 font-bold">{l(nextLesson.topic)}</p>
            <Button
              fullWidth
              variant="secondary"
              className="text-brand-800 mt-3 border-transparent"
              onClick={() => setJoinOpen(true)}
            >
              <Icon name="video" className="size-4" />
              {D.join}
            </Button>
          </div>
          <ul className="mt-3 space-y-2">
            {s.lessons.slice(1).map((lesson) => (
              <li
                key={lesson.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
              >
                <div className="w-14 shrink-0 rounded-lg bg-slate-50 py-1.5 text-center">
                  <p className="text-lg leading-none font-extrabold text-slate-900">
                    {parseDate(lesson.date).getDate()}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{lesson.time}</p>
                </div>
                <p className="min-w-0 flex-1 text-sm font-medium text-slate-800">
                  {l(lesson.topic)}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Weak topics */}
        <Card>
          <h2 className="text-lg font-bold text-slate-900">{D.weakTitle}</h2>
          <ul className="mt-4 space-y-2">
            {s.weakTopics.map((id) => (
              <li
                key={id}
                className="flex items-center justify-between gap-3 rounded-xl bg-amber-50 p-3"
              >
                <span className="min-w-0">
                  <span className="block font-semibold text-slate-900">{l(topics[id].name)}</span>
                  <span className="block text-xs text-slate-600">
                    {l(sections.find((x) => x.id === topics[id].section)!.name)}
                  </span>
                </span>
                <Button size="sm" variant="secondary" onClick={() => setPracticeTopic(id)}>
                  {D.practice}
                </Button>
              </li>
            ))}
          </ul>
        </Card>

        {/* Homework */}
        <Card>
          <h2 className="text-lg font-bold text-slate-900">{D.homeworkTitle}</h2>
          <ul className="mt-4 space-y-2">
            {s.homework.map((hw) => (
              <li
                key={hw.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
              >
                <span
                  className={cn(
                    'flex size-8 shrink-0 items-center justify-center rounded-lg',
                    hw.done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500',
                  )}
                >
                  <Icon name={hw.done ? 'check' : 'book'} className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      'block text-sm font-semibold',
                      hw.done ? 'text-slate-500 line-through' : 'text-slate-900',
                    )}
                  >
                    {l(hw.title)}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {fmt(D.due, { date: date.short(hw.due) })} ·{' '}
                    {fmt(D.questionsN, { n: hw.questions })}
                  </span>
                </span>
                {hw.done ? (
                  <Badge tone="success">{D.done}</Badge>
                ) : (
                  <Button size="sm" onClick={() => setPracticeTopic(hw.topic)}>
                    {D.start}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Practice by section and topic */}
      <section aria-labelledby="practice" className="mt-10">
        <h2 id="practice" className="text-2xl font-extrabold text-slate-900">
          {D.practiceTitle}
        </h2>
        <p className="mt-1 text-slate-600">{D.practiceText}</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {sections.map((sec) => {
            const pct = latest.sections[sec.id];
            const secTopics = Object.values(topics).filter((tp) => tp.section === sec.id);
            return (
              <Card key={sec.id} className="flex flex-col">
                <h3 className="font-bold text-slate-900">{l(sec.name)}</h3>
                <ProgressBar
                  value={pct}
                  size="sm"
                  className="mt-3"
                  label={`${pct}% ${D.lastResult}`}
                />
                <ul className="mt-4 space-y-1">
                  {secTopics.map((tp) => (
                    <li key={tp.id}>
                      <button
                        type="button"
                        onClick={() => setPracticeTopic(tp.id)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                      >
                        <span className="flex items-center gap-2">
                          {s.weakTopics.includes(tp.id) && (
                            <span
                              className="size-2 shrink-0 rounded-full bg-amber-500"
                              aria-hidden
                            />
                          )}
                          {l(tp.name)}
                        </span>
                        <span className="shrink-0 text-xs text-slate-500">
                          {topicQuestionCount(tp.id)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
        </div>
      </section>

      {practiceTopic && (
        <PracticeModal
          key={practiceTopic}
          topic={practiceTopic}
          contentLang={contentLang}
          onClose={() => setPracticeTopic(null)}
        />
      )}

      <Modal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title={D.joinTitle}
        closeLabel={t.common.close}
        footer={<Button onClick={() => setJoinOpen(false)}>{t.common.close}</Button>}
      >
        <p className="font-semibold text-slate-900">
          {l(nextLesson.topic)} · {date.short(nextLesson.date)}, {nextLesson.time}
        </p>
        <p className="mt-2 text-sm">{fmt(D.joinSoon, { time: nextLesson.time })}</p>
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{D.joinText}</p>
      </Modal>
    </Container>
  );
}
