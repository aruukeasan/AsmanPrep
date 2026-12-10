import { exam } from '../config';
import { useContent } from '../content/context';
import { comparisonOptions, type Question, type TeachingLang } from '../data';
import { useI18n } from '../i18n/context';
import { cn } from '../lib/cn';
import Icon from './Icon';

type Props = {
  question: Question;
  /** Language of the question content (the student's test language). */
  contentLang: TeachingLang;
  selected: number | null;
  onSelect?: (index: number) => void;
  /** Review mode: highlight correct / wrong answers, disable input. */
  review?: boolean;
  /** Hide the reading passage (e.g. in a compact review list). */
  hidePassage?: boolean;
};

/** Renders one question with options А–Д. Used by the diagnostic, results and practice. */
export default function QuestionView({
  question: q,
  contentLang,
  selected,
  onSelect,
  review,
  hidePassage,
}: Props) {
  const { t, lang } = useI18n();
  const D = t.diagnostic;
  const { passagesById } = useContent();
  const options = q.type === 'comparison' ? comparisonOptions : (q.options ?? []);
  const passage = q.passageId ? passagesById[q.passageId] : undefined;
  const name = `q-${q.id}`;

  return (
    <div className="space-y-5" lang={contentLang}>
      {passage && !hidePassage && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <p className="text-xs font-bold tracking-wide text-slate-500 uppercase" lang={lang}>
            {D.passage}
          </p>
          <h3 className="mt-1 font-bold text-slate-900">{passage.title[contentLang]}</h3>
          <p className="mt-2 leading-relaxed text-slate-700">{passage.text[contentLang]}</p>
        </div>
      )}

      <p id={`${name}-prompt`} className="text-lg leading-snug font-semibold text-slate-900">
        {q.prompt[contentLang]}
      </p>

      {q.type === 'comparison' && q.columnA && q.columnB && (
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: D.columnA, value: q.columnA[contentLang] },
            { label: D.columnB, value: q.columnB[contentLang] },
          ].map((col) => (
            <div
              key={col.label}
              className="rounded-2xl border-2 border-dashed border-slate-300 p-3 text-center sm:p-4"
            >
              <p className="text-xs font-bold text-slate-500">{col.label}</p>
              <p className="mt-1 font-semibold text-slate-900">{col.value}</p>
            </div>
          ))}
        </div>
      )}

      <div role="radiogroup" aria-labelledby={`${name}-prompt`} className="space-y-2">
        {options.map((opt, i) => {
          const isSelected = selected === i;
          const isCorrect = i === q.correct;
          const state = review
            ? isCorrect
              ? 'correct'
              : isSelected
                ? 'wrong'
                : 'idle'
            : isSelected
              ? 'selected'
              : 'idle';
          return (
            <label
              key={i}
              className={cn(
                'has-[:focus-visible]:outline-brand-600 flex items-center gap-3 rounded-xl border-2 p-3 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
                !review && 'cursor-pointer hover:border-slate-300',
                state === 'idle' && 'border-slate-200 bg-white',
                state === 'selected' && 'border-brand-600 bg-brand-50',
                state === 'correct' && 'border-emerald-500 bg-emerald-50',
                state === 'wrong' && 'border-rose-400 bg-rose-50',
              )}
            >
              <input
                type="radio"
                name={name}
                checked={isSelected}
                disabled={review}
                onChange={() => onSelect?.(i)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold',
                  state === 'selected' && 'bg-brand-700 text-white',
                  state === 'correct' && 'bg-emerald-600 text-white',
                  state === 'wrong' && 'bg-rose-500 text-white',
                  state === 'idle' && 'bg-slate-100 text-slate-700',
                )}
              >
                {exam.optionLabels[i]}
              </span>
              <span className="text-slate-800">
                <span className="sr-only">{exam.optionLabels[i]}. </span>
                {opt[contentLang]}
              </span>
              {review && isCorrect && (
                <Icon name="check" className="ml-auto size-5 shrink-0 text-emerald-600" />
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}
