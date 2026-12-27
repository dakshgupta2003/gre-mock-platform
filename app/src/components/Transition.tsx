/**
 * The untimed screen between sections.
 *
 * The clock for the next section does not start until "Begin section" is
 * pressed, which matches the real test's section-start screens. The current
 * five-section format has no scheduled break; the pre-2023 ten-minute break is
 * gone. An optional break is offered here because this is practice, but it is
 * off by default and labelled as a departure from the real thing.
 */
export function Transition({ label, questionCount, minutes, index, total, onBegin, isFirst }: {
  label: string; questionCount: number; minutes: number;
  index: number; total: number; onBegin: () => void; isFirst: boolean;
}) {
  // A single-section drill is the whole attempt, so "section 1 of 1" would be
  // counting to one.
  const drill = total === 1;
  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-100 px-6">
      <div className="w-full max-w-xl border border-neutral-400 bg-white p-8">
        <p className="text-xs uppercase tracking-wide text-neutral-500">
          {drill ? 'Practice section' : `Section ${index + 1} of ${total}`}
        </p>
        <h1 className="mt-1 text-2xl font-semibold">{label}</h1>
        <dl className="mt-5 space-y-1 text-sm">
          {questionCount ? (
            <div className="flex justify-between border-b border-neutral-200 py-1">
              <dt className="text-neutral-600">Questions</dt><dd className="font-medium">{questionCount}</dd>
            </div>
          ) : null}
          <div className="flex justify-between border-b border-neutral-200 py-1">
            <dt className="text-neutral-600">Time</dt><dd className="font-medium">{minutes} minutes</dd>
          </div>
        </dl>

        <p className="mt-5 text-sm leading-relaxed text-neutral-700">
          {drill && !questionCount
            ? 'One Analyze an Issue task, on the real clock. Spellcheck is off, as it is on the real test, and the response is not machine-scored: you score it yourself afterwards against the official descriptions.'
            : drill
            ? 'This section is delivered at its real length and on the real clock. You may move freely within it, change answers, and mark questions to return to. Once you submit it you cannot come back.'
            : isFirst
            ? 'The Analytical Writing section is always first. After it, the Verbal and Quantitative sections may appear in any order, as they do on the real test.'
            : 'You may move freely within this section, change answers, and mark questions to return to. Once you submit it you cannot come back.'}
        </p>
        <p className="mt-2 text-sm text-neutral-600">The clock starts when you begin.</p>

        <button onClick={onBegin}
          className="mt-6 w-full rounded bg-neutral-800 py-2 text-white hover:bg-neutral-700">
          Begin section
        </button>
      </div>
    </div>
  );
}
