import { useMemo, useState } from 'react';
import { useAuth } from '../auth/context';
import SectionBarChart from '../components/charts/SectionBarChart';
import GroupCard from '../components/GroupCard';
import Container from '../components/layout/Container';
import Icon from '../components/Icon';
import QuestionView from '../components/QuestionView';
import TelegramPreview from '../components/TelegramPreview';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Modal from '../components/ui/Modal';
import { exam } from '../config';
import { diagnosticQuestionsFor, useContent } from '../content/context';
import { recommendGroup, sections, topics, type TeachingLang } from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { cn } from '../lib/cn';
import { groupCheckoutPath, useGroupLabels } from '../lib/groups';
import { scoreDiagnostic } from '../lib/scoring';
import { isValidContact } from '../lib/validation';
import { toDiagnostic, useMyProgress } from '../progress/context';
import { useApp } from '../state/context';

function EmptyState() {
  const { t } = useI18n();
  return (
    <Container className="max-w-xl py-16 text-center">
      <span className="bg-brand-100 text-brand-700 mx-auto flex size-14 items-center justify-center rounded-full">
        <Icon name="target" className="size-7" />
      </span>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{t.results.emptyTitle}</h1>
      <p className="mt-2 text-slate-600">{t.results.emptyText}</p>
      <Button to="/diagnostic" size="lg" className="mt-6">
        {t.landing.heroCta}
      </Button>
    </Container>
  );
}

function Loading() {
  const { t } = useI18n();
  return (
    <Container className="py-16 text-center text-slate-500">
      <p role="status">{t.progress.loading}</p>
    </Container>
  );
}

/** Is this result kept on the server? Visitors are invited to sign up to keep it. */
function SaveStatus({ saved, refused }: { saved: boolean; refused: boolean }) {
  const { t } = useI18n();
  const { user, ready } = useAuth();
  const P = t.progress;
  const { saveFailed, reload } = useMyProgress();
  if (!ready) return null;
  if (!user) {
    return (
      <div className="bg-brand-50 ring-brand-200 mt-4 flex flex-col gap-3 rounded-2xl p-4 ring-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-bold text-slate-900">{P.keepTitle}</p>
          <p className="text-sm text-slate-700">{P.keepText}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button to="/signup" size="sm">
            {P.keepSignup}
          </Button>
          <Button to="/login" size="sm" variant="secondary">
            {P.keepLogin}
          </Button>
        </div>
      </div>
    );
  }
  if (user.role !== 'student' || refused) return null;
  if (saved) {
    return (
      <p
        role="status"
        className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-emerald-700"
      >
        <Icon name="check" className="size-4" />
        {P.saved}
      </p>
    );
  }
  if (saveFailed) {
    return (
      <p role="status" className="mt-3 flex flex-wrap items-center gap-2 text-sm text-amber-800">
        {P.saveFailed}
        <button type="button" onClick={reload} className="font-semibold underline">
          {P.retry}
        </button>
      </p>
    );
  }
  return (
    <p role="status" className="mt-3 text-sm text-slate-500">
      {P.saving}
    </p>
  );
}

export default function ResultsPage() {
  const { t, lang } = useI18n();
  const l = useLocalize();
  const R = t.results;
  const { state, update } = useApp();
  const content = useContent();
  const groupLabels = useGroupLabels();
  const [parentOpen, setParentOpen] = useState(false);
  const [contact, setContact] = useState(state.profile?.parentContact ?? '');
  const [contactError, setContactError] = useState<string>();
  const [sent, setSent] = useState(false);

  const mine = useMyProgress();
  // This device's finished test; else (logged in on another phone) the latest one on the server.
  const serverLatest = mine.progress?.results.filter((r) => r.kind === 'diagnostic').at(-1);
  const diagnostic = state.diagnostic?.finishedAt
    ? state.diagnostic
    : serverLatest
      ? toDiagnostic(serverLatest)
      : null;
  const questions = useMemo(
    () => (diagnostic?.finishedAt ? diagnosticQuestionsFor(diagnostic, content) : null),
    [diagnostic, content],
  );
  const result = useMemo(
    () => (diagnostic && questions ? scoreDiagnostic(diagnostic.answers, questions) : null),
    [diagnostic, questions],
  );

  if (!diagnostic?.finishedAt || !questions || !result) {
    return mine.loading ? <Loading /> : <EmptyState />;
  }

  const contentLang: TeachingLang = state.profile?.testLanguage ?? lang;
  const group = recommendGroup(content.groups, result.point);
  const above = result.low >= exam.universityThreshold;
  const firstName = state.profile?.name.split(' ')[0] ?? R.studentFallback;
  const reportId = Array.from(diagnostic.startedAt)
    .reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
    .toString(36)
    .slice(0, 6);

  const chartData = result.sectionResults.map((r) => ({
    name: l(sections.find((s) => s.id === r.section)!.name),
    percent: r.percent,
    detail: `${r.correct}/${r.total}`,
  }));

  const messageLines = [
    fmt(R.msgGreeting, { name: firstName }),
    fmt(R.msgScore, { low: result.low, high: result.high }),
    result.weakTopics.length
      ? fmt(R.msgWeak, { topics: result.weakTopics.map((id) => l(topics[id].name)).join(', ') })
      : R.noWeak,
    group &&
      fmt(R.msgGroup, { group: `${groupLabels.name(group)}, ${groupLabels.schedule(group)}` }),
    fmt(R.msgLink, { id: reportId }),
  ].filter((line): line is string => Boolean(line));

  const send = () => {
    if (!isValidContact(contact)) {
      setContactError(t.validation.contact);
      return;
    }
    setContactError(undefined);
    setSent(true);
    if (state.profile && state.profile.parentContact !== contact.trim()) {
      update({ profile: { ...state.profile, parentContact: contact.trim() } });
    }
  };

  // Marker position on the 0–245 scale bar.
  const pct = (n: number) => `${(n / exam.mainMaxScore) * 100}%`;

  return (
    <Container className="py-8 sm:py-12">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{R.title}</h1>
        <Button variant="secondary" onClick={() => setParentOpen(true)}>
          <Icon name="send" className="size-4" />
          {R.sendParent}
        </Button>
      </div>

      <SaveStatus saved={Boolean(diagnostic.savedId)} refused={Boolean(diagnostic.saveRefused)} />

      <div className="mt-6 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        {/* Predicted score */}
        <Card>
          <p className="text-sm font-semibold text-slate-500">{R.predicted}</p>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="text-5xl font-extrabold tracking-tight text-slate-900">
              {result.low}–{result.high}
            </span>
            <span className="text-slate-500">{fmt(R.outOf, { max: exam.mainMaxScore })}</span>
          </p>

          {/* Scale with range band and threshold marker */}
          <div className="relative mt-6 h-3 rounded-full bg-slate-100" aria-hidden>
            <div
              className="bg-brand-600 absolute inset-y-0 rounded-full"
              style={{
                left: pct(result.low),
                width: `calc(${pct(result.high)} - ${pct(result.low)})`,
              }}
            />
            <div
              className="absolute -inset-y-1.5 w-0.5 bg-slate-900"
              style={{ left: pct(exam.universityThreshold) }}
            />
          </div>
          <div className="relative mt-1.5 h-4 text-[11px] text-slate-500" aria-hidden>
            <span className="absolute left-0">0</span>
            <span
              className="absolute -translate-x-1/2 font-semibold text-slate-800"
              style={{ left: pct(exam.universityThreshold) }}
            >
              {exam.universityThreshold}
            </span>
            <span className="absolute right-0">{exam.mainMaxScore}</span>
          </div>

          <p
            className={cn(
              'mt-4 flex items-start gap-2 text-sm font-medium',
              above ? 'text-emerald-800' : 'text-amber-800',
            )}
          >
            <Icon name={above ? 'check' : 'target'} className="mt-0.5 size-4 shrink-0" />
            <span>
              {fmt(R.threshold, { n: exam.universityThreshold })}.{' '}
              {above ? R.aboveThreshold : R.belowThreshold}
            </span>
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">{R.correct}</dt>
              <dd className="text-lg font-bold text-slate-900">
                {result.correctCount}/{result.total}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">{R.time}</dt>
              <dd className="text-lg font-bold text-slate-900">
                {fmt(R.minutes, { n: Math.max(1, Math.round((diagnostic.durationSec ?? 0) / 60)) })}
              </dd>
            </div>
          </dl>

          <p className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
            <Icon name="info" className="size-4 shrink-0" />
            {R.estimateNote}
          </p>
        </Card>

        {/* Recommended group */}
        {group && (
          <GroupCard
            group={group}
            highlight
            eyebrow={R.groupTitle}
            action={
              <div className="flex flex-col gap-2">
                <p className="text-xs text-slate-500">{R.groupReason}</p>
                <Button to={groupCheckoutPath(group)} fullWidth>
                  {R.chooseGroup}
                </Button>
                <Button to="/packages" variant="ghost" fullWidth>
                  {R.allOptions}
                </Button>
              </div>
            }
          />
        )}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        {/* Sections chart + table view */}
        <Card>
          <h2 className="text-lg font-bold text-slate-900">{R.sectionsTitle}</h2>
          <div className="mt-4">
            <SectionBarChart data={chartData} caption={R.sectionsCaption} />
          </div>
          <div className="sr-only">
            <table>
              <caption>{R.sectionsTitle}</caption>
              <thead>
                <tr>
                  <th>{R.tableSection}</th>
                  <th>{R.tablePercent}</th>
                  <th>{R.tableCount}</th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((d) => (
                  <tr key={d.name}>
                    <td>{d.name}</td>
                    <td>{d.percent}</td>
                    <td>{d.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Weak topics */}
        <Card>
          <h2 className="text-lg font-bold text-slate-900">{R.weakTitle}</h2>
          {result.weakTopics.length ? (
            <>
              <p className="mt-1 text-sm text-slate-600">{R.weakText}</p>
              <ol className="mt-4 space-y-2">
                {result.weakTopics.map((id, i) => (
                  <li
                    key={id}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-sm font-bold text-amber-800">
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-semibold text-slate-900">
                        {l(topics[id].name)}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {l(sections.find((s) => s.id === topics[id].section)!.name)}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-600">{R.noWeak}</p>
          )}
        </Card>
      </div>

      {/* Explanations */}
      <section aria-labelledby="explanations" className="mt-10">
        <h2 id="explanations" className="text-2xl font-extrabold text-slate-900">
          {R.explanationsTitle}
        </h2>
        <div className="mt-4 space-y-3">
          {questions.map((q, i) => {
            const answer = diagnostic.answers[i];
            const ok = answer === q.correct;
            return (
              <details key={q.id} className="group rounded-2xl border border-slate-200 bg-white">
                <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
                  <span
                    className={cn(
                      'flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold',
                      ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800',
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className="line-clamp-1 text-sm font-semibold text-slate-900"
                      lang={contentLang}
                    >
                      {q.prompt[contentLang]}
                    </span>
                    <span className="text-xs text-slate-500">{l(topics[q.topic].name)}</span>
                  </span>
                  <Badge tone={ok ? 'success' : 'danger'}>
                    {ok ? '✓' : '✗'} {answer === null ? R.noAnswer : exam.optionLabels[answer]}
                  </Badge>
                </summary>
                <div className="border-t border-slate-100 p-4">
                  <QuestionView question={q} contentLang={contentLang} selected={answer} review />
                  <div className="bg-brand-50 mt-4 rounded-xl p-4 text-sm text-slate-800">
                    <p className="text-brand-800 font-bold">
                      {R.explanation} · {R.correctAnswer}: {exam.optionLabels[q.correct]}
                    </p>
                    <p className="mt-1" lang={contentLang}>
                      {q.explanation[contentLang]}
                    </p>
                  </div>
                </div>
              </details>
            );
          })}
        </div>
        <Button to="/diagnostic" variant="secondary" className="mt-6">
          {R.retake}
        </Button>
      </section>

      <Modal
        open={parentOpen}
        onClose={() => {
          setParentOpen(false);
          setSent(false);
        }}
        title={R.parentModalTitle}
        closeLabel={t.common.close}
        footer={
          sent ? (
            <Button onClick={() => setParentOpen(false)}>{t.common.close}</Button>
          ) : (
            <Button onClick={send}>
              <Icon name="send" className="size-4" />
              {R.send}
            </Button>
          )
        }
      >
        <p className="text-sm">{R.parentModalText}</p>
        <div className="mt-3">
          <TelegramPreview botName={R.botName} lines={messageLines} />
        </div>
        {sent ? (
          <p
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"
          >
            <Icon name="check" className="size-4 shrink-0" />
            {R.sent}
          </p>
        ) : (
          <div className="mt-4">
            <Input
              label={R.parentContact}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              error={contactError}
              inputMode="tel"
            />
          </div>
        )}
      </Modal>
    </Container>
  );
}
