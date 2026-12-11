import { useState } from 'react';
import { exam } from '../config';
import { useContent } from '../content/context';
import { topics, type TeachingLang, type TopicId } from '../data';
import { fmt, useI18n, useLocalize } from '../i18n/context';
import QuestionView from './QuestionView';
import Button from './ui/Button';
import Modal from './ui/Modal';

/** Practice a topic: answer → check → explanation → next. Remounted per topic via `key`. */
export default function PracticeModal({
  topic,
  contentLang,
  onClose,
}: {
  topic: TopicId;
  contentLang: TeachingLang;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const l = useLocalize();
  const D = t.dashboard;
  const { questions } = useContent();
  const items = questions.filter((q) => q.topic === topic);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const q = items[index];
  const isLast = index === items.length - 1;

  const check = () => {
    setChecked(true);
    if (selected === q.correct) setCorrectCount((c) => c + 1);
  };
  const next = () => {
    if (isLast) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setChecked(false);
  };

  let footer = null;
  if (q && !finished) {
    footer = checked ? (
      <Button onClick={next}>{isLast ? D.finishPractice : D.nextQuestion}</Button>
    ) : (
      <Button onClick={check} disabled={selected === null}>
        {D.check}
      </Button>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={l(topics[topic].name)}
      closeLabel={t.common.close}
      footer={footer}
    >
      {!q ? (
        <p>{D.noQuestions}</p>
      ) : finished ? (
        <p role="status" className="py-4 text-center text-lg font-bold text-slate-900">
          {fmt(correctCount === items.length ? D.practicePerfect : D.practiceDone, {
            n: correctCount,
            total: items.length,
          })}
        </p>
      ) : (
        <div className="space-y-4">
          <p className="text-xs font-semibold text-slate-500">
            {fmt(D.questionN, { n: index + 1, total: items.length })}
          </p>
          <QuestionView
            key={q.id}
            question={q}
            contentLang={contentLang}
            selected={selected}
            onSelect={setSelected}
            review={checked}
          />
          {checked && (
            <div role="status" className="bg-brand-50 rounded-xl p-4 text-sm">
              <p
                className={
                  selected === q.correct ? 'font-bold text-emerald-800' : 'font-bold text-rose-800'
                }
              >
                {selected === q.correct
                  ? D.correct
                  : `${D.wrong} · ${exam.optionLabels[q.correct]}`}
              </p>
              <p className="mt-1 text-slate-800" lang={contentLang}>
                {q.explanation[contentLang]}
              </p>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
