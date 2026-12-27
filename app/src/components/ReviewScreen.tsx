import { useState } from 'react';
import type { Section, SectionAttempt } from '../types';
import { isAnswered } from '../lib/grade';

/**
 * The in-section review screen: every question with its answered and marked
 * state, click to jump back, and the only route to submitting the section early.
 *
 * Submitting is confirmed, because it cannot be undone: once a section closes,
 * the real test never lets you back in, and neither does this.
 */
export function ReviewScreen({ section, sectionAttempt, onJump, onBack, onSubmit }: {
  section: Section;
  sectionAttempt: SectionAttempt;
  onJump: (index: number) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const unanswered = section.questions.filter((q) => !isAnswered(sectionAttempt.states[q.id]?.response)).length;

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-1 text-lg font-semibold">Review your answers</h2>
      <p className="mb-4 text-sm text-neutral-600">
        You may return to any question while time remains. Once you submit this section you cannot come back to it.
      </p>

      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-neutral-100 text-left">
            <th className="border border-neutral-300 px-2 py-1 w-20">Question</th>
            <th className="border border-neutral-300 px-2 py-1">Status</th>
            <th className="border border-neutral-300 px-2 py-1 w-24">Marked</th>
            <th className="border border-neutral-300 px-2 py-1 w-24"></th>
          </tr>
        </thead>
        <tbody>
          {section.questions.map((q, i) => {
            const st = sectionAttempt.states[q.id];
            const done = isAnswered(st?.response);
            return (
              <tr key={q.id} className={i % 2 ? 'bg-neutral-50' : ''}>
                <td className="border border-neutral-300 px-2 py-1">{i + 1}</td>
                <td className={`border border-neutral-300 px-2 py-1 ${done ? 'text-neutral-800' : 'font-semibold text-amber-700'}`}>
                  {done ? 'Answered' : 'Not answered'}
                </td>
                <td className="border border-neutral-300 px-2 py-1">{st?.marked ? 'Marked' : ''}</td>
                <td className="border border-neutral-300 px-2 py-1">
                  <button onClick={() => onJump(i)} className="text-blue-700 underline">Go to</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="mt-6 flex items-center gap-3">
        <button onClick={onBack} className="rounded border border-neutral-500 bg-white px-4 py-1.5 text-sm">
          Return to question
        </button>
        {confirming ? (
          <div className="flex items-center gap-3 rounded border border-amber-400 bg-amber-50 px-3 py-2 text-sm">
            <span>
              Submit this section{unanswered ? ` with ${unanswered} question${unanswered === 1 ? '' : 's'} unanswered` : ''}?
              This cannot be undone.
            </span>
            <button onClick={onSubmit} className="rounded bg-neutral-800 px-3 py-1 text-white">Yes, submit</button>
            <button onClick={() => setConfirming(false)} className="underline">Cancel</button>
          </div>
        ) : (
          <button onClick={() => setConfirming(true)} className="rounded bg-neutral-800 px-4 py-1.5 text-sm text-white">
            Submit section
          </button>
        )}
      </div>
    </div>
  );
}
