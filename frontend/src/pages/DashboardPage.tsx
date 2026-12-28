import { useState, type ReactNode } from 'react';
import ScoreLineChart from '../components/charts/ScoreLineChart';
import Container from '../components/layout/Container';
import Icon, { type IconName } from '../components/Icon';
import InviteCodeCard from '../components/InviteCodeCard';
import LinkedParentsCard from '../components/LinkedParentsCard';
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
  type SectionScores,
  type TeachingLang,
  type TopicId,
} from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { cn } from '../lib/cn';
import { parseDate, useDateFormat } from '../lib/date';
import { useGroupLabels } from '../lib/groups';
import { useResultLabel, useMyProgress } from '../progress/context';
import { useApp } from '../state/context';
import type { Me } from '../auth/types';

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

/** Demo dashboard (sample student), for visitors who aren't logged in as a student. */
function DemoDashboard() {
  const { t, lang } = useI18n();
  const l = useLocalize();
  const D = t.dashboard;
  const date = useDateFormat();
  const groupLabels = useGroupLabels();
  const { state } = useApp();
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
                {chartData.map((d, i) => (
                  <tr key={i}>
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
        <WeakTopicsCard weakTopics={s.weakTopics} onPick={setPracticeTopic} />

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

      <PracticeSection
        percents={latest.sections}
        weakTopics={s.weakTopics}
        onPick={setPracticeTopic}
      />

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

/** Practice by section and topic: last result per section, weak topics marked. */
function PracticeSection({
  percents,
  weakTopics,
  onPick,
}: {
  /** Percent per section from the latest test; null = no test yet. */
  percents: SectionScores | null;
  weakTopics: TopicId[];
  onPick: (topic: TopicId) => void;
}) {
  const { t } = useI18n();
  const l = useLocalize();
  const D = t.dashboard;
  const { questions } = useContent();
  const topicQuestionCount = (id: TopicId) => questions.filter((q) => q.topic === id).length;

  return (
    <section aria-labelledby="practice" className="mt-10">
      <h2 id="practice" className="text-2xl font-extrabold text-slate-900">
        {D.practiceTitle}
      </h2>
      <p className="mt-1 text-slate-600">{D.practiceText}</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((sec) => {
          const pct = percents?.[sec.id];
          const secTopics = Object.values(topics).filter((tp) => tp.section === sec.id);
          return (
            <Card key={sec.id} className="flex flex-col">
              <h3 className="font-bold text-slate-900">{l(sec.name)}</h3>
              {pct !== undefined && (
                <ProgressBar
                  value={pct}
                  size="sm"
                  className="mt-3"
                  label={`${pct}% ${D.lastResult}`}
                />
              )}
              <ul className="mt-4 space-y-1">
                {secTopics.map((tp) => (
                  <li key={tp.id}>
                    <button
                      type="button"
                      onClick={() => onPick(tp.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-2">
                        {weakTopics.includes(tp.id) && (
                          <span className="size-2 shrink-0 rounded-full bg-amber-500" aria-hidden />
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
  );
}

/** Weak topics of the latest test, each with a "practice" button. */
function WeakTopicsCard({
  weakTopics,
  onPick,
}: {
  weakTopics: TopicId[];
  onPick: (topic: TopicId) => void;
}) {
  const { t } = useI18n();
  const l = useLocalize();
  const D = t.dashboard;
  return (
    <Card>
      <h2 className="text-lg font-bold text-slate-900">{D.weakTitle}</h2>
      {weakTopics.length === 0 ? (
        <p className="mt-2 text-sm text-slate-600">{t.results.noWeak}</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {weakTopics.map((id) => (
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
              <Button size="sm" variant="secondary" onClick={() => onPick(id)}>
                {D.practice}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** Loading, "server asleep" and "test not saved yet" notes, with a retry button. */
function ProgressNotes() {
  const { t } = useI18n();
  const P = t.progress;
  const { loading, failed, saveFailed, reload } = useMyProgress();
  const note = loading ? P.loading : failed ? P.loadFailed : saveFailed ? P.saveFailed : null;
  if (!note) return null;
  return (
    <p
      role="status"
      className={cn(
        'mt-3 flex flex-wrap items-center gap-2 text-sm',
        loading ? 'text-slate-500' : 'text-amber-800',
      )}
    >
      {note}
      {!loading && (
        <button type="button" onClick={reload} className="font-semibold underline">
          {P.retry}
        </button>
      )}
    </p>
  );
}

/** The real dashboard of a logged-in student: their own saved results. */
function MyDashboard({ me }: { me: Me }) {
  const { t, lang } = useI18n();
  const D = t.dashboard;
  const P = t.progress;
  const date = useDateFormat();
  const resultLabel = useResultLabel();
  const { progress } = useMyProgress();
  const [practiceTopic, setPracticeTopic] = useState<TopicId | null>(null);

  const firstName = me.name.split(' ')[0];
  const contentLang: TeachingLang = me.student?.testLanguage ?? lang;
  const target = progress?.student.targetScore ?? me.student?.targetScore ?? 150;
  const results = progress?.results ?? [];
  const latest = results.at(-1);
  const prev = results.at(-2);
  const first = results[0];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysLeft = Math.max(
    0,
    Math.round((parseDate(ORT_DATE).getTime() - today.getTime()) / 86400000),
  );

  const chartData = results.map((r, i) => ({
    label: resultLabel(results, i),
    date: date.short(r.date),
    score: r.score,
  }));
  const progressPct =
    latest && first
      ? target <= first.score
        ? 100
        : Math.min(
            100,
            Math.max(0, Math.round(((latest.score - first.score) / (target - first.score)) * 100)),
          )
      : 0;
  const change = latest && prev ? latest.score - prev.score : null;

  return (
    <Container className="py-8 sm:py-10">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
        {fmt(D.greeting, { name: firstName })}
      </h1>
      <p className="mt-1 text-slate-600">{fmt(D.subtitle, { days: daysLeft })}</p>
      <ProgressNotes />

      {me.student && (
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">
          <InviteCodeCard code={me.student.inviteCode} expiresAt={me.student.inviteCodeExpiresAt} />
          <LinkedParentsCard parents={me.parents ?? []} />
        </div>
      )}

      {!latest ? (
        progress && (
          <Card className="mt-6 text-center">
            <span className="bg-brand-100 text-brand-700 mx-auto flex size-12 items-center justify-center rounded-full">
              <Icon name="target" className="size-6" />
            </span>
            <h2 className="mt-3 text-lg font-bold text-slate-900">{P.emptyTitle}</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">{P.emptyText}</p>
            <Button to="/diagnostic" className="mt-4">
              {P.emptyCta}
            </Button>
          </Card>
        )
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi
              icon="chart"
              label={D.latestScore}
              value={latest.score}
              sub={
                change === null ? (
                  fmt(P.range, { low: latest.low, high: latest.high })
                ) : (
                  <span
                    className={cn(
                      'font-semibold',
                      change >= 0 ? 'text-emerald-700' : 'text-rose-700',
                    )}
                  >
                    {fmt(P.changeSince, { change: `${change >= 0 ? '+' : ''}${change}` })}
                  </span>
                )
              }
            />
            <Kpi
              icon="target"
              label={D.target}
              value={target}
              sub={fmt(D.toTarget, { n: Math.max(0, target - latest.score) })}
            />
            <Kpi
              icon="check"
              label={t.results.correct}
              value={`${latest.correct}/${latest.total}`}
            />
            <Kpi icon="book" tone="amber" label={P.testsTaken} value={results.length} />
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <Card>
              <h2 className="text-lg font-bold text-slate-900">{D.chartTitle}</h2>
              <div className="mt-4">
                <ScoreLineChart
                  data={chartData}
                  target={target}
                  threshold={exam.universityThreshold}
                  targetLabel={fmt(D.chartTarget, { n: target })}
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
                    {chartData.map((d, i) => (
                      <tr key={i}>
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
                  label={fmt(D.progressText, { from: first.score, to: target, pct: progressPct })}
                />
              </div>
            </Card>
            <WeakTopicsCard weakTopics={latest.weakTopics} onPick={setPracticeTopic} />
          </div>
        </>
      )}

      {/* Lessons and homework come with a group (tutor panel step). */}
      <Card className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-bold text-slate-900">{P.groupTitle}</h2>
          <p className="text-sm text-slate-600">{P.groupText}</p>
        </div>
        <Button to="/packages" variant="secondary" className="shrink-0">
          {P.groupCta}
        </Button>
      </Card>

      <PracticeSection
        percents={latest?.sections ?? null}
        weakTopics={latest?.weakTopics ?? []}
        onPick={setPracticeTopic}
      />

      {practiceTopic && (
        <PracticeModal
          key={practiceTopic}
          topic={practiceTopic}
          contentLang={contentLang}
          onClose={() => setPracticeTopic(null)}
        />
      )}
    </Container>
  );
}

export default function DashboardPage() {
  const { user, ready } = useAuth();
  const { t } = useI18n();
  if (!ready) {
    return (
      <Container className="py-16 text-center text-slate-500">
        <p role="status">{t.common.loading}</p>
      </Container>
    );
  }
  return user?.role === 'student' ? <MyDashboard me={user} /> : <DemoDashboard />;
}
