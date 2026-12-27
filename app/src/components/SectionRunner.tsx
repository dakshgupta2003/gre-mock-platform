import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Question, Response, Section, SectionAttempt } from '../types';
import { QuestionView } from './QuestionView';
import { Calculator } from './Calculator';
import { ReviewScreen } from './ReviewScreen';
import { useDeadline, formatClock } from '../lib/useDeadline';
import { isAnswered } from '../lib/grade';

/**
 * Delivers one Verbal or Quantitative section.
 *
 * Reproduces the navigation the real test allows: move freely forward and back
 * within the section, change answers, mark a question and return to it, and open
 * a review screen listing every question's state. What it does not allow is
 * leaving and coming back - once a section is submitted it is closed, as on the
 * real test.
 */
interface Props {
  section: Section;
  sectionAttempt: SectionAttempt;
  onUpdate: (sa: SectionAttempt) => void;
  onSubmit: (reason: 'manual' | 'expired') => void;
  sectionLabel: string;
}

export function SectionRunner({ section, sectionAttempt, onUpdate, onSubmit, sectionLabel }: Props) {
  const [index, setIndex] = useState(0);
  const [showReview, setShowReview] = useState(false);
  const [showCalc, setShowCalc] = useState(false);
  const [timerHidden, setTimerHidden] = useState(false);
  const [enteredAt, setEnteredAt] = useState(() => Date.now());

  const q: Question | undefined = section.questions[index];

  const expire = useCallback(() => onSubmit('expired'), [onSubmit]);
  const { msLeft, clockSuspect } = useDeadline(sectionAttempt.deadlineAt, expire);

  const warn5 = msLeft <= 5 * 60_000 && msLeft > 60_000;
  const warn1 = msLeft <= 60_000;

  // Time spent per question is recorded even when the timer is hidden, since the
  // score report uses it to flag rushed and stalled questions.
  useEffect(() => {
    setEnteredAt(Date.now());
    if (!q) return;
    const prev = sectionAttempt.states[q.id];
    onUpdate({
      ...sectionAttempt,
      states: {
        ...sectionAttempt.states,
        [q.id]: { ...prev, visitCount: prev.visitCount + 1, firstSeenAt: prev.firstSeenAt ?? Date.now() },
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const commitTime = useCallback(() => {
    if (!q) return sectionAttempt;
    const spent = Date.now() - enteredAt;
    const prev = sectionAttempt.states[q.id];
    return {
      ...sectionAttempt,
      states: { ...sectionAttempt.states, [q.id]: { ...prev, msOnQuestion: prev.msOnQuestion + spent } },
    };
  }, [q, enteredAt, sectionAttempt]);

  const go = (next: number) => {
    onUpdate(commitTime());
    setIndex(Math.max(0, Math.min(section.questions.length - 1, next)));
    setShowReview(false);
  };

  const setResponse = (r: Response) => {
    if (!q) return;
    const prev = sectionAttempt.states[q.id];
    onUpdate({
      ...sectionAttempt,
      states: { ...sectionAttempt.states, [q.id]: { ...prev, response: r, lastChangedAt: Date.now() } },
    });
  };

  const toggleMark = () => {
    if (!q) return;
    const prev = sectionAttempt.states[q.id];
    onUpdate({ ...sectionAttempt, states: { ...sectionAttempt.states, [q.id]: { ...prev, marked: !prev.marked } } });
  };

  const answeredCount = useMemo(
    () => section.questions.filter((x) => isAnswered(sectionAttempt.states[x.id]?.response)).length,
    [section.questions, sectionAttempt.states],
  );

  if (!q) return <p className="p-8">This section has no questions.</p>;

  const state = sectionAttempt.states[q.id];
  const passage = q.passageId ? section.passages?.[q.passageId] : undefined;

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex items-center justify-between border-b-2 border-neutral-700 bg-neutral-200 px-5 py-2">
        <div className="text-sm font-semibold">{sectionLabel}</div>
        <div className="flex items-center gap-4 text-sm">
          <span>Question {index + 1} of {section.questions.length}</span>
          <span
            className={[
              'rounded px-2 py-0.5 font-mono tabular-nums',
              warn1 ? 'bg-red-600 text-white' : warn5 ? 'bg-amber-300' : 'bg-white',
            ].join(' ')}
            aria-live={warn1 || warn5 ? 'assertive' : 'off'}
          >
            {timerHidden ? (warn1 ? 'under 1 min' : warn5 ? 'under 5 min' : '--:--') : formatClock(msLeft)}
          </span>
          <button className="text-xs underline" onClick={() => setTimerHidden((v) => !v)}>
            {timerHidden ? 'Show time' : 'Hide time'}
          </button>
        </div>
      </header>

      {clockSuspect ? (
        <div className="border-b border-amber-400 bg-amber-100 px-5 py-1 text-xs text-amber-900">
          The system clock appears to have changed during this section. The deadline is unchanged; the section will still end on time.
        </div>
      ) : null}

      <main className="flex-1 overflow-y-auto px-6 py-6">
        {showReview ? (
          <ReviewScreen
            section={section}
            sectionAttempt={sectionAttempt}
            onJump={(i) => go(i)}
            onBack={() => setShowReview(false)}
            onSubmit={() => { onUpdate(commitTime()); onSubmit('manual'); }}
          />
        ) : (
          <QuestionView
            question={q}
            passage={passage}
            response={state.response}
            onChange={setResponse}
          />
        )}
      </main>

      {showCalc ? <Calculator onClose={() => setShowCalc(false)} /> : null}

      <footer className="flex items-center justify-between border-t-2 border-neutral-700 bg-neutral-200 px-5 py-2">
        <div className="flex items-center gap-2">
          <button onClick={() => go(index - 1)} disabled={index === 0}
            className="rounded border border-neutral-500 bg-white px-3 py-1 text-sm disabled:opacity-40">Back</button>
          <button onClick={() => go(index + 1)} disabled={index === section.questions.length - 1}
            className="rounded border border-neutral-500 bg-white px-3 py-1 text-sm disabled:opacity-40">Next</button>
          <label className="ml-3 flex cursor-pointer items-center gap-1 text-sm">
            <input type="checkbox" checked={state.marked} onChange={toggleMark} />
            Mark
          </label>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="text-neutral-600">{answeredCount}/{section.questions.length} answered</span>
          {section.measure === 'quant' ? (
            <button onClick={() => setShowCalc((v) => !v)}
              className="rounded border border-neutral-500 bg-white px-3 py-1">Calculator</button>
          ) : null}
          <button onClick={() => { onUpdate(commitTime()); setShowReview(true); }}
            className="rounded border border-neutral-500 bg-white px-3 py-1">Review</button>
        </div>
      </footer>
    </div>
  );
}
