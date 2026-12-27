import { useMemo, useState } from 'react';
import type { Attempt, ScoreReport as Report } from '../types';
import { AWA_SCALE, TYPE_LABELS, deliveredQuestions } from '../lib/report';
import { QuestionView } from './QuestionView';
import { isCorrect } from '../lib/grade';

type Filter = 'all' | 'wrong' | 'marked' | 'rushed' | 'skipped';

export function ScoreReportView({ attempt, report, onSelfScore, onHome }: {
  attempt: Attempt;
  report: Report;
  onSelfScore: (score: number) => void;
  onHome: () => void;
}) {
  const [filter, setFilter] = useState<Filter>('wrong');
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => deliveredQuestions(attempt).map(({ q, sectionKey }) => {
    const st = attempt.sectionAttempts[sectionKey]?.states[q.id];
    const t = report.timing.find((x) => x.questionId === q.id);
    return {
      q, sectionKey, state: st,
      correct: isCorrect(q, st?.response),
      marked: st?.marked ?? false,
      ms: st?.msOnQuestion ?? 0,
      flag: t?.flag,
    };
  }), [attempt, report]);

  const shown = rows.filter((r) =>
    filter === 'all' ? true
    // "wrong" means answered and got it wrong. Unanswered questions are also
    // not correct, but lumping them in here buries the questions worth studying
    // under a list of ones never seen; they have their own filter.
    : filter === 'wrong' ? !r.correct && r.flag !== 'skipped'
    : filter === 'marked' ? r.marked
    : filter === 'skipped' ? r.flag === 'skipped'
    : r.flag === 'rushed');

  // A one-section drill examines one measure, so the other two cards would read
  // "130 est., 0 of 0 correct" - a score for something that was never asked.
  const practice = report.kind === 'practice';
  const showVerbal = report.verbal.outOf > 0;
  const showQuant = report.quant.outOf > 0;
  const showAwa = !practice || report.sectionsDelivered.includes('awa');
  const cards = [showVerbal, showQuant, showAwa].filter(Boolean).length;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{practice ? 'Practice section report' : 'Score report'}</h1>
          {practice ? (
            <p className="mt-1 text-sm text-neutral-600">
              One section, delivered at full length and on the real clock.
              {showVerbal || showQuant
                ? ' No adaptive routing applies to a single section, so the difficulty was the one you chose.'
                : ''}
            </p>
          ) : null}
        </div>
        <button onClick={onHome} className="rounded border border-neutral-400 bg-white px-3 py-1 text-sm">Home</button>
      </div>

      <div className={`mt-6 grid gap-4 ${cards > 1 ? 'sm:grid-cols-3' : 'sm:max-w-xs'}`}>
        {showVerbal ? <ScoreCard title="Verbal Reasoning" m={report.verbal} practice={practice} /> : null}
        {showQuant ? <ScoreCard title="Quantitative Reasoning" m={report.quant} practice={practice} /> : null}
        {showAwa ? (
          <div className="border border-neutral-300 bg-white p-4">
            <div className="text-xs uppercase tracking-wide text-neutral-500">Analytical Writing</div>
            <div className="mt-1 text-3xl font-semibold tabular-nums">
              {report.awa.selfScore ?? '\u2014'}<span className="text-base font-normal text-neutral-500"> / 6</span>
            </div>
            <div className="mt-1 text-xs text-neutral-500">{report.awa.wordCount} words written</div>
          </div>
        ) : null}
      </div>

      {showVerbal || showQuant ? (
        <p className="mt-3 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <strong>The 130&ndash;170 figures above are estimates, not GRE scores.</strong> ETS does not publish its
          raw-to-scaled conversion, and the real conversion depends on the exact pair of sections delivered
          {practice ? ', which a single section is not' : ''}.
          Treat the raw counts and the breakdowns below as the real signal. (Scale table: {report.scaleTableVersion}.)
        </p>
      ) : null}

      {showAwa ? (
      <section className="mt-8">
        <h2 className="mb-2 text-lg font-semibold">Score your essay</h2>
        <p className="mb-3 text-sm text-neutral-600">
          Analytical Writing is not machine-scored here. Read your response against the official score-level
          descriptions and choose the score that fits. ETS reports this measure from 0 to 6 in half-point
          increments, so the halves are selectable even though ETS describes only the whole points. The headlines
          below are summaries; the full descriptions are published by ETS at{' '}
          <a className="text-blue-700 underline" target="_blank" rel="noreferrer"
            href="https://www.ets.org/gre/test-takers/general-test/prepare/content/analytical-writing/scoring.html">
            ets.org
          </a>.
        </p>
        <div className="space-y-1">
          {AWA_SCALE.map((l) => {
            const half = l.score % 1 !== 0;
            return (
              <button key={l.score} onClick={() => onSelfScore(l.score)}
                className={[
                  'flex w-full items-start gap-3 border px-3 py-2 text-left text-sm',
                  report.awa.selfScore === l.score ? 'border-blue-600 bg-blue-50' : 'border-neutral-300 bg-white hover:border-neutral-500',
                  // Half-points are real reported scores but carry no published
                  // description, so they sit visually between the levels.
                  half ? 'pl-8 text-neutral-500' : '',
                ].join(' ')}>
                <span className="w-8 shrink-0 font-semibold tabular-nums">{l.score}</span>
                <span className={half ? 'italic' : 'text-neutral-700'}>{l.headline}</span>
              </button>
            );
          })}
        </div>
      </section>
      ) : null}

      {/* A writing-only drill scores no questions, so every breakdown below is
          empty and the headings would stand over nothing. */}
      {rows.length ? (
      <section className="mt-8 grid gap-8 md:grid-cols-2">
        <Breakdown title="By question type"
          rows={report.byType.map((r) => ({ label: TYPE_LABELS[r.type] ?? r.type, ...r }))} />
        <Breakdown title="By content area"
          rows={report.byContentArea.map((r) => ({ label: r.area, ...r }))} />
      </section>
      ) : null}

      {rows.length ? (
      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Answer review</h2>
          <div className="flex gap-1 text-sm">
            {(['wrong', 'skipped', 'marked', 'rushed', 'all'] as Filter[]).map((f) => (
              <button key={f} onClick={() => setFilter(f)}
                className={`rounded border px-2 py-1 ${filter === f ? 'border-neutral-700 bg-neutral-800 text-white' : 'border-neutral-400 bg-white'}`}>
                {f === 'rushed' ? 'rushed & wrong' : f === 'skipped' ? 'not answered' : f}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="text-sm text-neutral-600">Nothing matches this filter.</p>
        ) : (
          <ul className="space-y-2">
            {shown.map((r) => (
              <li key={r.q.id} className="border border-neutral-300 bg-white">
                <button onClick={() => setOpen(open === r.q.id ? null : r.q.id)}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${r.correct ? 'bg-green-600' : 'bg-red-500'}`} />
                  <span className="w-28 shrink-0 text-xs uppercase tracking-wide text-neutral-500">{r.sectionKey}</span>
                  <span className="flex-1 truncate">{TYPE_LABELS[r.q.type] ?? r.q.type} &mdash; {r.q.contentArea.split('.').slice(1).join(' / ')}</span>
                  <span className="shrink-0 text-xs tabular-nums text-neutral-500">{(r.ms / 1000).toFixed(0)}s</span>
                  {r.flag ? <span className="shrink-0 rounded bg-amber-100 px-1.5 text-xs text-amber-800">{r.flag}</span> : null}
                  {r.marked ? <span className="shrink-0 rounded bg-neutral-200 px-1.5 text-xs">marked</span> : null}
                </button>
                {open === r.q.id ? (
                  <div className="border-t border-neutral-200 px-4 py-4">
                    <QuestionView
                      question={r.q}
                      passage={r.q.passageId ? attempt.sections[r.sectionKey]?.passages?.[r.q.passageId] : undefined}
                      response={r.state!.response}
                      onChange={() => {}}
                      review
                    />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      ) : null}
    </div>
  );
}

function ScoreCard({ title, m, practice }: {
  title: string;
  m: { raw: number; outOf: number; tier: string; scaledEstimate: number };
  practice?: boolean;
}) {
  return (
    <div className="border border-neutral-300 bg-white p-4">
      <div className="text-xs uppercase tracking-wide text-neutral-500">{title}</div>
      <div className="mt-1 text-3xl font-semibold tabular-nums">
        {m.scaledEstimate}
        <span className="text-base font-normal text-neutral-500"> est.</span>
      </div>
      <div className="mt-1 text-sm text-neutral-700">{m.raw} of {m.outOf} correct</div>
      {/* In a mock the tier is the one the adaptive second section was routed to;
          in a drill there is no second section and the tier was simply chosen. */}
      <div className="text-xs text-neutral-500">
        {practice ? `delivered at ${m.tier} difficulty` : `second section delivered at ${m.tier} difficulty`}
      </div>
    </div>
  );
}

function Breakdown({ title, rows }: { title: string; rows: { label: string; correct: number; total: number }[] }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-600">{title}</h3>
      <ul className="space-y-1.5">
        {rows.map((r) => {
          const pct = r.total ? Math.round((r.correct / r.total) * 100) : 0;
          return (
            <li key={r.label}>
              <div className="flex justify-between text-sm">
                <span className="truncate pr-2">{r.label}</span>
                <span className="shrink-0 tabular-nums text-neutral-600">{r.correct}/{r.total}</span>
              </div>
              <div className="mt-0.5 h-1.5 w-full bg-neutral-200">
                <div className={`h-1.5 ${pct >= 70 ? 'bg-green-600' : pct >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                  style={{ width: `${pct}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
