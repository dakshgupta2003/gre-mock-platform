import { useCallback, useState } from 'react';
import type { Section, SectionAttempt } from '../types';
import { useDeadline, formatClock } from '../lib/useDeadline';

/**
 * Analytical Writing: one "Analyze an Issue" task, 30 minutes.
 *
 * A plain textarea on purpose. The real interface gives you cut, copy, paste and
 * undo and nothing else - no spellcheck, no formatting, no word count - so
 * spellcheck is turned off here. The word count is shown because this is
 * practice, not the test, and pacing is the thing worth learning.
 */
export function AwaEditor({ section, sectionAttempt, onUpdate, onSubmit }: {
  section: Section;
  sectionAttempt: SectionAttempt;
  onUpdate: (sa: SectionAttempt) => void;
  onSubmit: (reason: 'manual' | 'expired') => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const expire = useCallback(() => onSubmit('expired'), [onSubmit]);
  const { msLeft } = useDeadline(sectionAttempt.deadlineAt, expire);

  const state = sectionAttempt.states['essay'];
  const text = state?.response.kind === 'essay' ? state.response.text : '';
  const words = (text.match(/\S+/g) ?? []).length;
  const warn = msLeft <= 5 * 60_000;

  const setText = (t: string) => {
    onUpdate({
      ...sectionAttempt,
      states: { ...sectionAttempt.states, essay: { ...state, response: { kind: 'essay', text: t }, lastChangedAt: Date.now() } },
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex items-center justify-between border-b-2 border-neutral-700 bg-neutral-200 px-5 py-2">
        <div className="text-sm font-semibold">Analytical Writing &mdash; Analyze an Issue</div>
        <div className="flex items-center gap-3 text-sm">
          <span className="text-neutral-600">{words} words</span>
          <span className={`rounded px-2 py-0.5 font-mono tabular-nums ${warn ? 'bg-amber-300' : 'bg-white'}`}>
            {formatClock(msLeft)}
          </span>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-4xl">
          <div className="mb-4 border border-neutral-300 bg-neutral-50 p-4 font-test text-lg leading-relaxed"
            dangerouslySetInnerHTML={{ __html: section.prompt?.html ?? '' }} />
          <div className="mb-4 text-sm leading-relaxed text-neutral-700"
            dangerouslySetInnerHTML={{ __html: section.prompt?.instructionsHtml ?? '' }} />

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            className="h-[48vh] w-full resize-none border border-neutral-400 p-3 font-mono text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Type your response here."
            aria-label="Essay response"
          />
          <p className="mt-2 text-xs text-neutral-500">
            Spellcheck is off, as it is on the real test. This response is not machine-scored:
            after the test you will score it yourself against the official score-level descriptions.
          </p>
        </div>
      </main>

      <footer className="flex items-center justify-end gap-3 border-t-2 border-neutral-700 bg-neutral-200 px-5 py-2">
        {confirming ? (
          <>
            <span className="text-sm">Submit your essay and continue? This cannot be undone.</span>
            <button onClick={() => onSubmit('manual')} className="rounded bg-neutral-800 px-3 py-1 text-sm text-white">Yes, submit</button>
            <button onClick={() => setConfirming(false)} className="text-sm underline">Cancel</button>
          </>
        ) : (
          <button onClick={() => setConfirming(true)} className="rounded bg-neutral-800 px-4 py-1.5 text-sm text-white">
            Submit essay
          </button>
        )}
      </footer>
    </div>
  );
}
