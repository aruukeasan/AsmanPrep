import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Container from '../components/layout/Container';
import Icon from '../components/Icon';
import QuestionView from '../components/QuestionView';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import ProgressBar from '../components/ui/ProgressBar';
import { diagnosticQuestionsFor, useContent } from '../content/context';
import { sections, type Question, type TeachingLang } from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import { cn } from '../lib/cn';
import { useApp } from '../state/context';
import type { DiagnosticState } from '../state/types';

const DURATION_SEC = 25 * 60;

function formatTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function secondsLeft(startedAt: string, now: number) {
  return Math.max(0, DURATION_SEC - Math.floor((now - Date.parse(startedAt)) / 1000));
}

/** Intro screen: what the test is, rules, start button. */
function Intro({ onStart, contentLang }: { onStart: () => void; contentLang: TeachingLang }) {
  const { t } = useI18n();
  const { state } = useApp();
  const D = t.diagnostic;
  return (
    <Container className="max-w-2xl py-8 sm:py-12">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{D.title}</h1>
      <p className="mt-2 text-slate-600">{D.intro}</p>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {D.facts.map((f) => (
          <li
            key={f}
            className="rounded-xl bg-white p-3 text-center text-sm font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200"
          >
            {f}
          </li>
        ))}
      </ul>
      <Card className="mt-6">
        <h2 className="font-bold text-slate-900">{D.rulesTitle}</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          {D.rules.map((r) => (
            <li key={r} className="flex gap-2">
              <Icon name="check" className="text-brand-600 mt-0.5 size-4 shrink-0" />
              {r}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-slate-500">
          {fmt(D.contentLang, { lang: t.teachingLang[contentLang] })}
        </p>
      </Card>
      {!state.profile && (
        <div className="mt-4 flex flex-col gap-2 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <span>{D.signupHint}</span>
          <Button to="/signup" variant="secondary" size="sm">
            {D.signupLink}
          </Button>
        </div>
      )}
      <Button size="lg" fullWidth className="mt-6" onClick={onStart}>
        {D.start}
        <Icon name="arrowRight" />
      </Button>
    </Container>
  );
}

/** Shown when the test was already completed. */
function Done({ onRetake }: { onRetake: () => void }) {
  const { t } = useI18n();
  const D = t.diagnostic;
  return (
    <Container className="max-w-xl py-16 text-center">
      <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <Icon name="check" className="size-7" />
      </span>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{D.doneTitle}</h1>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Button to="/results">{D.seeResults}</Button>
        <Button variant="secondary" onClick={onRetake}>
          {D.retake}
        </Button>
      </div>
    </Container>
  );
}

/** The test itself: one question per screen. */
function Runner({
  diagnostic,
  questions,
  contentLang,
}: {
  diagnostic: DiagnosticState;
  /** The questions of this test, in the same order as diagnostic.answers. */
  questions: Question[];
  contentLang: TeachingLang;
}) {
  const total = questions.length;
  const { t } = useI18n();
  const l = useLocalize();
  const D = t.diagnostic;
  const { update } = useApp();
  const navigate = useNavigate();
  const [index, setIndex] = useState(() => {
    const firstEmpty = diagnostic.answers.findIndex((a) => a === null);
    return firstEmpty === -1 ? total - 1 : firstEmpty;
  });
  const [now, setNow] = useState(() => Date.now());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const question = questions[index];
  const answers = diagnostic.answers;
  const answeredCount = answers.filter((a) => a !== null).length;
  const unanswered = total - answeredCount;
  const remaining = secondsLeft(diagnostic.startedAt, now);
  const sectionIndex = sections.findIndex((s) => s.id === question.section);

  const finish = useCallback(() => {
    const finishedAt = new Date();
    update({
      diagnostic: {
        ...diagnostic,
        finishedAt: finishedAt.toISOString(),
        durationSec: Math.min(
          DURATION_SEC,
          Math.round((finishedAt.getTime() - Date.parse(diagnostic.startedAt)) / 1000),
        ),
      },
    });
    navigate('/results');
  }, [diagnostic, navigate, update]);

  // Tick every second; finish automatically when time runs out.
  useEffect(() => {
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (secondsLeft(diagnostic.startedAt, current) === 0) finish();
    }, 1000);
    return () => window.clearInterval(id);
  }, [diagnostic.startedAt, finish]);

  const select = (choice: number) => {
    const next = [...answers];
    next[index] = choice;
    update({ diagnostic: { ...diagnostic, answers: next } });
  };

  const go = (i: number) => {
    setIndex(i);
    window.scrollTo({ top: 0 });
  };

  const lowTime = remaining <= 120;

  return (
    <Container className="max-w-3xl py-6 sm:py-10">
      {/* Status bar */}
      <div className="sticky top-16 z-10 -mx-4 border-b border-slate-200 bg-slate-50/95 px-4 pt-2 pb-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:bg-white sm:px-5 sm:pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {D.section} {sectionIndex + 1}/{sections.length}
            </p>
            <p className="truncate text-sm font-bold text-slate-900">
              {l(sections[sectionIndex].name)}
            </p>
          </div>
          <div
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold tabular-nums',
              lowTime ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-800',
            )}
            role="timer"
            aria-label={`${D.timeLeft}: ${formatTime(remaining)}`}
          >
            <Icon name="clock" className="size-4" />
            {formatTime(remaining)}
          </div>
        </div>
        <ProgressBar
          value={index + 1}
          max={total}
          size="sm"
          className="mt-3"
          label={fmt(D.questionOf, { n: index + 1, total })}
        />
      </div>

      <h1 className="sr-only">{D.title}</h1>

      {/* Question */}
      <Card className="mt-5">
        <div className="mb-4 flex justify-end">
          <span className="text-xs text-slate-500">
            {answeredCount}/{total} {D.answered}
          </span>
        </div>
        <QuestionView
          key={question.id}
          question={question}
          contentLang={contentLang}
          selected={answers[index]}
          onSelect={select}
        />
      </Card>

      {/* Back / next */}
      <div className="mt-5 flex gap-3">
        <Button
          variant="secondary"
          size="lg"
          disabled={index === 0}
          onClick={() => go(index - 1)}
          className="flex-1 sm:flex-none"
        >
          <Icon name="arrowLeft" />
          {t.common.back}
        </Button>
        {index < total - 1 ? (
          <Button
            size="lg"
            onClick={() => go(index + 1)}
            className="flex-1 sm:ml-auto sm:flex-none"
          >
            {t.common.next}
            <Icon name="arrowRight" />
          </Button>
        ) : (
          <Button
            size="lg"
            onClick={() => setConfirmOpen(true)}
            className="flex-1 sm:ml-auto sm:flex-none"
          >
            {D.finish}
          </Button>
        )}
      </div>

      {/* Question navigator */}
      <nav aria-label={D.navigator} className="mt-8">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-700">{D.navigator}</p>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="text-brand-700 hover:text-brand-800 text-sm font-semibold"
          >
            {D.finish}
          </button>
        </div>
        <ol className="mt-3 grid grid-cols-8 gap-2 sm:grid-cols-15">
          {questions.map((q, i) => (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === index ? 'step' : undefined}
                aria-label={`${fmt(D.questionOf, { n: i + 1, total })}, ${answers[i] === null ? D.unansweredShort : D.answered}`}
                className={cn(
                  'flex aspect-square w-full items-center justify-center rounded-lg text-xs font-bold',
                  i === index && 'ring-brand-600 ring-2 ring-offset-1',
                  answers[i] !== null
                    ? 'bg-brand-700 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200',
                )}
              >
                {i + 1}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={D.confirmTitle}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
              {D.confirmCancel}
            </Button>
            <Button onClick={finish}>{D.confirmOk}</Button>
          </>
        }
      >
        {unanswered > 0 ? fmt(D.confirmUnanswered, { n: unanswered }) : D.confirmAll}
      </Modal>
    </Container>
  );
}

export default function DiagnosticPage() {
  const { lang } = useI18n();
  const { state, update } = useApp();
  const content = useContent();
  const contentLang: TeachingLang = state.profile?.testLanguage ?? lang;
  const diagnostic = state.diagnostic;
  // null if there is no test yet, or the saved one no longer matches the questions.
  const questions = diagnostic ? diagnosticQuestionsFor(diagnostic, content) : null;

  const start = () => {
    const ids = content.diagnosticQuestions.map((q) => q.id);
    update({
      diagnostic: {
        questionIds: ids,
        answers: Array(ids.length).fill(null),
        startedAt: new Date().toISOString(),
      },
    });
    window.scrollTo({ top: 0 });
  };

  if (diagnostic && questions) {
    if (diagnostic.finishedAt) return <Done onRetake={start} />;
    return <Runner diagnostic={diagnostic} questions={questions} contentLang={contentLang} />;
  }
  return <Intro onStart={start} contentLang={contentLang} />;
}
