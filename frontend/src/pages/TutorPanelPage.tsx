import { useState, type FormEvent } from 'react';
import Container from '../components/layout/Container';
import Icon from '../components/Icon';
import TutorAvatar from '../components/TutorAvatar';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import {
  DEMO_TODAY,
  groups,
  regionsById,
  roster,
  topics,
  tutorsById,
  type Group,
  type TopicId,
  type Weekday,
} from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { cn } from '../lib/cn';
import { parseDate, useDateFormat } from '../lib/date';
import { useGroupLabels } from '../lib/groups';
import { loadJSON, saveJSON } from '../lib/storage';

const TUTOR_ID = 'aibek';
const WEEKDAYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

type AssignedHomework = {
  id: string;
  groupId: string;
  topic: TopicId;
  title: string;
  due: string;
  questions: number;
};
type PanelState = {
  attendance: Record<string, string[]>; // key `${groupId}:${date}` → present student ids
  homework: AssignedHomework[];
};

/** Next lesson date (YYYY-MM-DD) on or after the demo "today". */
function nextLessonDate(g: Group): string {
  const start = parseDate(DEMO_TODAY);
  for (let i = 1; i <= 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (g.days.includes(WEEKDAYS[d.getDay()])) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
  }
  return DEMO_TODAY;
}

function addDays(iso: string, n: number) {
  const d = parseDate(iso);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function TutorPanelPage() {
  const { t } = useI18n();
  const l = useLocalize();
  const T = t.tutorPanel;
  const date = useDateFormat();
  const labels = useGroupLabels();
  const tutor = tutorsById[TUTOR_ID];
  const myGroups = groups.filter((g) => g.tutorId === TUTOR_ID);

  const [groupId, setGroupId] = useState(myGroups[0].id);
  const [panel, setPanel] = useState<PanelState>(() =>
    loadJSON<PanelState>('tutorPanel', { attendance: {}, homework: [] }),
  );
  const savePanel = (next: PanelState) => {
    setPanel(next);
    saveJSON('tutorPanel', next);
  };

  const group = myGroups.find((g) => g.id === groupId)!;
  const students = roster.filter((r) => r.groupId === groupId);
  const lessonDate = nextLessonDate(group);
  const attendanceKey = `${groupId}:${lessonDate}`;
  const savedPresent = panel.attendance[attendanceKey];

  const [present, setPresent] = useState<Record<string, string[]>>({});
  const currentPresent = present[attendanceKey] ?? savedPresent ?? [];
  const [savedNote, setSavedNote] = useState<string | null>(null);

  // Group stats.
  const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
  const avgScore = avg(students.map((s) => s.latestScore));
  const avgGain = avg(students.map((s) => s.latestScore - s.previousScore));
  const weakCounts = new Map<TopicId, number>();
  students.forEach((s) =>
    s.weakTopics.forEach((tp) => weakCounts.set(tp, (weakCounts.get(tp) ?? 0) + 1)),
  );
  const [commonTopic, commonCount] = [...weakCounts.entries()].sort((a, b) => b[1] - a[1])[0];

  // Homework form.
  const [hwTopic, setHwTopic] = useState<TopicId | ''>('');
  const [hwTitle, setHwTitle] = useState('');
  const [hwDue, setHwDue] = useState(addDays(DEMO_TODAY, 3));
  const [hwQuestions, setHwQuestions] = useState('10');
  const [hwErrors, setHwErrors] = useState<Partial<Record<'topic' | 'title', string>>>({});
  const groupHomework = panel.homework.filter((h) => h.groupId === groupId);

  const togglePresent = (id: string) => {
    setSavedNote(null);
    const next = currentPresent.includes(id)
      ? currentPresent.filter((x) => x !== id)
      : [...currentPresent, id];
    setPresent({ ...present, [attendanceKey]: next });
  };
  const markAll = () => {
    setSavedNote(null);
    setPresent({ ...present, [attendanceKey]: students.map((s) => s.id) });
  };
  const saveAttendance = () => {
    savePanel({ ...panel, attendance: { ...panel.attendance, [attendanceKey]: currentPresent } });
    setSavedNote(fmt(T.attendanceSaved, { n: currentPresent.length, total: students.length }));
  };

  const assign = (e: FormEvent) => {
    e.preventDefault();
    const errs: typeof hwErrors = {};
    if (!hwTopic) errs.topic = t.validation.choose;
    if (!hwTitle.trim()) errs.title = t.validation.required;
    setHwErrors(errs);
    if (Object.keys(errs).length || !hwTopic) return;
    savePanel({
      ...panel,
      homework: [
        {
          id: `hw-${Date.now()}`,
          groupId,
          topic: hwTopic,
          title: hwTitle.trim(),
          due: hwDue,
          questions: Number(hwQuestions),
        },
        ...panel.homework,
      ],
    });
    setHwTitle('');
    setHwTopic('');
  };

  const removeHomework = (id: string) =>
    savePanel({ ...panel, homework: panel.homework.filter((h) => h.id !== id) });

  const mathTopics = Object.values(topics).filter((tp) => tp.section === 'math');

  return (
    <Container className="py-8 sm:py-10">
      <div className="flex items-center gap-4">
        <TutorAvatar tutor={tutor} />
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{T.title}</h1>
          <p className="text-sm text-slate-600">{fmt(T.subtitle, { name: tutor.name })}</p>
        </div>
      </div>

      {/* Group tabs */}
      <div role="tablist" aria-label={T.groups} className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {myGroups.map((g) => (
          <button
            key={g.id}
            type="button"
            role="tab"
            id={`tab-${g.id}`}
            aria-selected={g.id === groupId}
            aria-controls="group-panel"
            onClick={() => {
              setGroupId(g.id);
              setSavedNote(null);
            }}
            className={cn(
              'shrink-0 rounded-xl border px-4 py-2.5 text-left transition-colors',
              g.id === groupId
                ? 'border-brand-700 bg-brand-700 text-white'
                : 'border-slate-300 bg-white hover:border-slate-400',
            )}
          >
            <span className="block text-sm font-bold">{labels.name(g)}</span>
            <span
              className={cn(
                'block text-xs',
                g.id === groupId ? 'text-brand-100' : 'text-slate-500',
              )}
            >
              {labels.schedule(g)}
              {g.regions ? ` · ${t.group.regions}` : ''}
            </span>
          </button>
        ))}
      </div>

      <div
        id="group-panel"
        role="tabpanel"
        aria-labelledby={`tab-${groupId}`}
        className="mt-5 space-y-5"
      >
        {/* Stats */}
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Card className="p-4">
            <dt className="text-xs text-slate-500">{t.profile.students}</dt>
            <dd className="mt-1 text-2xl font-extrabold text-slate-900">{students.length}</dd>
          </Card>
          <Card className="p-4">
            <dt className="text-xs text-slate-500">{T.avgScore}</dt>
            <dd className="mt-1 text-2xl font-extrabold text-slate-900">{avgScore}</dd>
          </Card>
          <Card className="p-4">
            <dt className="text-xs text-slate-500">{T.avgGain}</dt>
            <dd className="mt-1 text-2xl font-extrabold text-emerald-700">+{avgGain}</dd>
          </Card>
          <Card className="p-4">
            <dt className="text-xs text-slate-500">{T.commonWeak}</dt>
            <dd className="mt-1 text-sm font-bold text-slate-900">
              {fmt(T.commonWeakN, { topic: l(topics[commonTopic].name), n: commonCount })}
            </dd>
          </Card>
        </dl>

        {/* Roster + attendance */}
        <Card padded={false}>
          <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {T.rosterTitle} · {T.attendanceTitle}
              </h2>
              <p className="text-sm text-slate-500">
                {fmt(T.lesson, { date: date.short(lessonDate), time: group.time })}
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={markAll}>
              {T.markAll}
            </Button>
          </div>

          {/* Desktop table */}
          <div className="hidden md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs text-slate-500">
                  <th scope="col" className="px-5 py-3 font-semibold">
                    {T.colStudent}
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    {T.colScore}
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    {T.colWeak}
                  </th>
                  <th scope="col" className="px-3 py-3 font-semibold">
                    {T.colHomework}
                  </th>
                  <th scope="col" className="px-5 py-3 text-center font-semibold">
                    {T.colPresent}
                  </th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const diff = s.latestScore - s.previousScore;
                  return (
                    <tr key={s.id} className="border-b border-slate-100 last:border-0">
                      <th scope="row" className="px-5 py-3 text-left font-normal">
                        <span className="block font-semibold text-slate-900">{s.name}</span>
                        <span className="text-xs text-slate-500">
                          {l(regionsById[s.region].city)}
                        </span>
                      </th>
                      <td className="px-3 py-3">
                        <span className="font-bold text-slate-900">{s.latestScore}</span>{' '}
                        <span
                          className={cn(
                            'text-xs font-semibold',
                            diff >= 0 ? 'text-emerald-700' : 'text-rose-700',
                          )}
                        >
                          {diff >= 0 ? '+' : ''}
                          {diff}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {s.weakTopics.map((tp) => (
                            <Badge key={tp} tone="warning">
                              {l(topics[tp].name)}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {s.homeworkDone}/{s.homeworkTotal}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={fmt(T.presentLabel, { name: s.name })}
                          checked={currentPresent.includes(s.id)}
                          onChange={() => togglePresent(s.id)}
                          className="accent-brand-700 size-5 cursor-pointer"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="divide-y divide-slate-100 md:hidden">
            {students.map((s) => {
              const diff = s.latestScore - s.previousScore;
              return (
                <li key={s.id} className="flex gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{s.name}</p>
                    <p className="text-xs text-slate-500">
                      {l(regionsById[s.region].city)} · {T.colScore}:{' '}
                      <b className="text-slate-900">{s.latestScore}</b>{' '}
                      <span className={diff >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                        ({diff >= 0 ? '+' : ''}
                        {diff})
                      </span>{' '}
                      · {T.colHomework}: {s.homeworkDone}/{s.homeworkTotal}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {s.weakTopics.map((tp) => (
                        <Badge key={tp} tone="warning">
                          {l(topics[tp].name)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <label className="flex shrink-0 flex-col items-center gap-1 text-[11px] text-slate-500">
                    <input
                      type="checkbox"
                      aria-label={fmt(T.presentLabel, { name: s.name })}
                      checked={currentPresent.includes(s.id)}
                      onChange={() => togglePresent(s.id)}
                      className="accent-brand-700 size-6 cursor-pointer"
                    />
                    {T.colPresent}
                  </label>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-3 border-t border-slate-100 p-5 sm:flex-row sm:items-center">
            <Button onClick={saveAttendance}>{T.saveAttendance}</Button>
            {savedNote && (
              <p
                role="status"
                className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700"
              >
                <Icon name="check" className="size-4" />
                {savedNote}
              </p>
            )}
          </div>
        </Card>

        {/* Homework */}
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <h2 className="text-lg font-bold text-slate-900">{T.homeworkTitle}</h2>
            <p className="mt-1 text-sm text-amber-800">
              {fmt(T.hwSuggest, { topic: l(topics[commonTopic].name) })}
            </p>
            <form noValidate onSubmit={assign} className="mt-4 space-y-4">
              <Select
                label={T.hwTopic}
                value={hwTopic}
                placeholder={t.validation.choose}
                onChange={(e) => setHwTopic(e.target.value as TopicId)}
                error={hwErrors.topic}
                options={mathTopics.map((tp) => ({ value: tp.id, label: l(tp.name) }))}
              />
              <Input
                label={T.hwTitle}
                placeholder={T.hwTitlePlaceholder}
                value={hwTitle}
                onChange={(e) => setHwTitle(e.target.value)}
                error={hwErrors.title}
              />
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label={T.hwDue}
                  type="date"
                  min={DEMO_TODAY}
                  value={hwDue}
                  onChange={(e) => setHwDue(e.target.value)}
                />
                <Select
                  label={T.hwQuestions}
                  value={hwQuestions}
                  onChange={(e) => setHwQuestions(e.target.value)}
                  options={['5', '8', '10', '12', '15'].map((n) => ({ value: n, label: n }))}
                />
              </div>
              <Button type="submit" fullWidth>
                {T.hwAssign}
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="text-lg font-bold text-slate-900">{T.hwAssigned}</h2>
            {groupHomework.length ? (
              <ul className="mt-4 space-y-2" aria-live="polite">
                {groupHomework.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 p-3"
                  >
                    <span className="bg-brand-100 text-brand-700 flex size-8 shrink-0 items-center justify-center rounded-lg">
                      <Icon name="book" className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">{h.title}</span>
                      <span className="block text-xs text-slate-500">
                        {l(topics[h.topic].name)} ·{' '}
                        {fmt(t.dashboard.questionsN, { n: h.questions })}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {fmt(T.hwAssignedTo, { n: students.length, date: date.short(h.due) })}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeHomework(h.id)}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      {T.remove}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-slate-500" aria-live="polite">
                {T.hwNone}
              </p>
            )}
          </Card>
        </div>
      </div>
    </Container>
  );
}
