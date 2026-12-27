import { useCallback, useEffect, useState } from 'react';
import type { Attempt, ScoreReport, Section, SectionAttempt, SectionKey, Tier } from './types';
import {
  BANK_COUNTS, buildAttempt, buildPracticeAttempt, buildSecondSection, newSectionAttempt,
  type BuildWarning, type PracticeSpec,
} from './lib/buildAttempt';
import { SectionRunner } from './components/SectionRunner';
import { AwaEditor } from './components/AwaEditor';
import { Transition } from './components/Transition';
import { ScoreReportView } from './components/ScoreReport';
import { buildReport } from './lib/report';
import { routeTier } from './lib/scaleTable';
import { isCorrect } from './lib/grade';
import { allReports, loadFinished, loadInProgress, saveAttempt, saveReport, abandonAll } from './lib/db';

type Screen = 'home' | 'transition' | 'section' | 'report';

const SHORT_LABELS: Record<SectionKey, string> = {
  awa: 'Writing',
  v1: 'Verbal (12)',
  v2: 'Verbal (15)',
  q1: 'Quant (12)',
  q2: 'Quant (15)',
};

const LABELS: Record<SectionKey, string> = {
  awa: 'Analytical Writing',
  v1: 'Verbal Reasoning — Section 1',
  v2: 'Verbal Reasoning — Section 2',
  q1: 'Quantitative Reasoning — Section 1',
  q2: 'Quantitative Reasoning — Section 2',
};

export function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [report, setReport] = useState<ScoreReport | null>(null);
  const [warnings, setWarnings] = useState<BuildWarning[]>([]);
  const [history, setHistory] = useState<ScoreReport[]>([]);
  const [resumable, setResumable] = useState<Attempt | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      setHistory(await allReports());
      setResumable((await loadInProgress()) ?? null);
    })();
  }, [screen]);

  const persist = useCallback((a: Attempt) => {
    setAttempt(a);
    void saveAttempt(a);
  }, []);

  /**
   * Start a mock, or a single-section drill. Both abandon any attempt already in
   * progress, because two open attempts would both claim to be resumable and the
   * clock on the older one is still running against an absolute deadline.
   */
  const start = async (spec?: PracticeSpec) => {
    setBusy(true);
    // Generation is synchronous and does a fair amount of work, so yield once to
    // let the button's pressed state paint before the main thread is occupied.
    await new Promise((r) => setTimeout(r, 0));
    await abandonAll();
    const seed = `${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 8)}`;
    const { attempt: a, warnings: w } = spec ? buildPracticeAttempt(seed, spec) : buildAttempt(seed);
    setWarnings(w);
    persist(a);
    setScreen('transition');
    setBusy(false);
  };

  const currentKey = (a: Attempt): SectionKey => a.sectionOrder[a.currentIndex];

  /**
   * Prepare the section about to be delivered. The second section of each
   * measure is built here rather than up front, because its difficulty depends
   * on how the first section of that measure went.
   */
  const beginSection = () => {
    if (!attempt) return;
    const key = currentKey(attempt);
    let a = attempt;

    if (!a.sections[key]) {
      const measure = key.startsWith('v') ? 'verbal' : 'quant';
      const firstKey: SectionKey = measure === 'verbal' ? 'v1' : 'q1';
      const first = a.sections[firstKey];
      const firstAttempt = a.sectionAttempts[firstKey];
      const raw = first && firstAttempt
        ? first.questions.filter((q) => isCorrect(q, firstAttempt.states[q.id]?.response)).length
        : 0;
      const tier: Tier = routeTier(raw, first?.questions.length || 1);
      const w: BuildWarning[] = [];
      const section = buildSecondSection(a, measure, tier, w);
      if (w.length) setWarnings((prev) => [...prev, ...w]);
      a = { ...a, sections: { ...a.sections, [key]: section } };
    }

    const section = a.sections[key]!;
    a = { ...a, sectionAttempts: { ...a.sectionAttempts, [key]: newSectionAttempt(section) } };
    persist(a);
    setScreen('section');
  };

  const updateSectionAttempt = (sa: SectionAttempt) => {
    if (!attempt) return;
    persist({ ...attempt, sectionAttempts: { ...attempt.sectionAttempts, [sa.sectionKey]: sa } });
  };

  const submitSection = (reason: 'manual' | 'expired') => {
    if (!attempt) return;
    const key = currentKey(attempt);
    const sa = attempt.sectionAttempts[key];
    let a: Attempt = {
      ...attempt,
      sectionAttempts: { ...attempt.sectionAttempts, [key]: { ...sa, submittedAt: Date.now(), submitReason: reason } },
    };

    if (key === 'awa') {
      const st = sa.states['essay'];
      const text = st?.response.kind === 'essay' ? st.response.text : '';
      a = { ...a, essay: { promptId: a.sections.awa.prompt!.id, text, wordCount: (text.match(/\S+/g) ?? []).length } };
    }

    const next = a.currentIndex + 1;
    if (next >= a.sectionOrder.length) {
      a = { ...a, currentIndex: next, status: 'submitted', finishedAt: Date.now() };
      const r = buildReport(a);
      persist(a);
      void saveReport(r);
      setReport(r);
      setScreen('report');
      return;
    }

    a = { ...a, currentIndex: next };
    persist(a);
    setScreen('transition');
  };

  const selfScore = (score: number) => {
    if (!report) return;
    const r = { ...report, awa: { ...report.awa, selfScore: score } };
    setReport(r);
    void saveReport(r);
  };

  // ---- screens ----

  if (screen === 'report' && attempt && report) {
    return <ScoreReportView attempt={attempt} report={report} onSelfScore={selfScore}
      onHome={() => { setScreen('home'); setAttempt(null); setReport(null); }} />;
  }

  if (screen === 'transition' && attempt) {
    const key = currentKey(attempt);
    const known: Section | undefined = attempt.sections[key];
    const isAwa = key === 'awa';
    const minutes = known?.timeMinutes ?? (key === 'v1' ? 18 : key === 'v2' ? 23 : key === 'q1' ? 21 : 26);
    const count = known?.questionCount ?? (key.endsWith('1') ? 12 : 15);
    return (
      <Transition
        label={LABELS[key]}
        questionCount={isAwa ? 0 : count}
        minutes={minutes}
        index={attempt.currentIndex}
        total={attempt.sectionOrder.length}
        isFirst={attempt.currentIndex === 0}
        onBegin={beginSection}
      />
    );
  }

  if (screen === 'section' && attempt) {
    const key = currentKey(attempt);
    const section = attempt.sections[key]!;
    const sa = attempt.sectionAttempts[key]!;
    if (section.measure === 'awa') {
      return <AwaEditor section={section} sectionAttempt={sa} onUpdate={updateSectionAttempt} onSubmit={submitSection} />;
    }
    return (
      <SectionRunner
        key={key}
        section={section}
        sectionAttempt={sa}
        onUpdate={updateSectionAttempt}
        onSubmit={submitSection}
        sectionLabel={LABELS[key]}
      />
    );
  }

  return (
    <Home
      onStart={() => void start()}
      onPractice={(spec) => void start(spec)}
      busy={busy}
      warnings={warnings}
      history={history}
      resumable={resumable}
      onResume={(a) => { setAttempt(a); setScreen(a.sectionAttempts[a.sectionOrder[a.currentIndex]] ? 'section' : 'transition'); }}
      onOpenReport={async (id) => {
        const found = await loadFinished(id);
        if (!found) return;
        setAttempt(found.attempt);
        setReport(found.report);
        setScreen('report');
      }}
    />
  );
}

function Home({ onStart, onPractice, busy, warnings, history, resumable, onResume, onOpenReport }: {
  onStart: () => void; onPractice: (spec: PracticeSpec) => void;
  busy: boolean; warnings: BuildWarning[];
  history: ScoreReport[]; resumable: Attempt | null; onResume: (a: Attempt) => void;
  onOpenReport: (attemptId: string) => void;
}) {
  const [measure, setMeasure] = useState<PracticeSpec['measure']>('verbal');
  const [sectionNumber, setSectionNumber] = useState<1 | 2>(1);
  const [tier, setTier] = useState<Tier>('medium');

  const lengths: Record<PracticeSpec['measure'], [string, string]> = {
    verbal: ['12 questions, 18 minutes', '15 questions, 23 minutes'],
    quant: ['12 questions, 21 minutes', '15 questions, 26 minutes'],
    awa: ['one task, 30 minutes', 'one task, 30 minutes'],
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-semibold">GRE practice</h1>
      <p className="mt-2 text-neutral-600">
        A full-length mock in the current ETS format: Analytical Writing first (30 minutes),
        then two Verbal sections (12 questions in 18 minutes, 15 in 23) and two Quantitative sections
        (12 in 21 minutes, 15 in 26), the four in any order. About 1 hour 58 minutes in total.
      </p>

      <div className="mt-6 flex gap-3">
        <button onClick={onStart} disabled={busy}
          className="rounded bg-neutral-800 px-5 py-2 text-white hover:bg-neutral-700 disabled:opacity-50">
          {busy ? 'Generating…' : 'Start a full mock test'}
        </button>
        {resumable ? (
          <button onClick={() => onResume(resumable)} className="rounded border border-neutral-400 bg-white px-5 py-2">
            Resume test in progress
          </button>
        ) : null}
      </div>

      <section className="mt-8 border border-neutral-300 bg-white p-4">
        <h2 className="text-lg font-semibold">Practice one section</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Same generator, same length, same clock as the mock &mdash; just one section. A drill has no second
          section to route from, so you choose the difficulty yourself.
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-4 text-sm">
          <label className="flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wide text-neutral-500">Section</span>
            <select value={measure} onChange={(e) => setMeasure(e.target.value as PracticeSpec['measure'])}
              className="rounded border border-neutral-400 bg-white px-2 py-1">
              <option value="verbal">Verbal Reasoning</option>
              <option value="quant">Quantitative Reasoning</option>
              <option value="awa">Analytical Writing</option>
            </select>
          </label>

          {measure === 'awa' ? null : (
            <>
              <label className="flex flex-col gap-1">
                <span className="text-xs uppercase tracking-wide text-neutral-500">Length</span>
                <select value={sectionNumber} onChange={(e) => setSectionNumber(Number(e.target.value) as 1 | 2)}
                  className="rounded border border-neutral-400 bg-white px-2 py-1">
                  <option value={1}>{lengths[measure][0]}</option>
                  <option value={2}>{lengths[measure][1]}</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs uppercase tracking-wide text-neutral-500">Difficulty</span>
                <select value={tier} onChange={(e) => setTier(e.target.value as Tier)}
                  className="rounded border border-neutral-400 bg-white px-2 py-1">
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </label>
            </>
          )}

          <button onClick={() => onPractice({ measure, sectionNumber, tier })} disabled={busy}
            className="rounded border border-neutral-700 bg-white px-4 py-1.5 hover:bg-neutral-100 disabled:opacity-50">
            {busy ? 'Generating…' : 'Start this section'}
          </button>
        </div>

        <p className="mt-3 text-xs text-neutral-500">
          Starting anything here abandons a test already in progress.
        </p>
      </section>

      {warnings.length ? (
        <div className="mt-6 border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="font-semibold">What this mock cannot yet do faithfully</div>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {warnings.map((w, i) => <li key={i}>{w.detail}</li>)}
          </ul>
        </div>
      ) : null}

      <div className="mt-8 border border-neutral-300 bg-white p-4 text-sm">
        <div className="font-semibold">Where the questions come from</div>
        <p className="mt-1 text-neutral-700">
          Quantitative questions are generated from parametrised templates whose answers are computed, not authored,
          so every test is new and no key can be wrong. Text Completion and Sentence Equivalence are generated from
          sentence frames written for this project, with synonymy and distractor safety verified against Open English
          WordNet (CC BY 4.0). Reading Comprehension questions are hand-written against public-domain passages
          ({BANK_COUNTS.passagesWithQuestions} of {BANK_COUNTS.passages} collected passages have questions so far).
          No ETS material is reproduced anywhere.
        </p>
        <p className="mt-2 text-neutral-700">
          The 130&ndash;170 scores this app reports are <strong>estimates</strong>. ETS does not publish its
          raw-to-scaled conversion. Raw counts and the per-area breakdown are the honest signal.
        </p>
      </div>

      {history.length ? (
        <section className="mt-8">
          <h2 className="mb-2 text-lg font-semibold">Past attempts</h2>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-neutral-100 text-left">
                <th className="border border-neutral-300 px-2 py-1">Attempt</th>
                <th className="border border-neutral-300 px-2 py-1">Kind</th>
                <th className="border border-neutral-300 px-2 py-1">Verbal (est.)</th>
                <th className="border border-neutral-300 px-2 py-1">Quant (est.)</th>
                <th className="border border-neutral-300 px-2 py-1">AWA</th>
              </tr>
            </thead>
            <tbody>
              {history.map((r) => (
                <tr key={r.attemptId} className="hover:bg-neutral-50">
                  <td className="border border-neutral-300 px-2 py-1">
                    <button onClick={() => onOpenReport(r.attemptId)} className="text-blue-700 underline">
                      {r.attemptId.replace(/^(attempt|practice)-/, '')}
                    </button>
                  </td>
                  <td className="border border-neutral-300 px-2 py-1">
                    {r.kind === 'practice'
                      ? (r.sectionsDelivered ?? []).map((k) => SHORT_LABELS[k]).join(', ') || 'section'
                      : 'full mock'}
                  </td>
                  {/* A drill examines one measure; the other is not scored, and a
                      raw "130 (0/0)" would read as a score for work never set. */}
                  <td className="border border-neutral-300 px-2 py-1 tabular-nums">
                    {r.verbal.outOf > 0 ? `${r.verbal.scaledEstimate} (${r.verbal.raw}/${r.verbal.outOf})` : '—'}
                  </td>
                  <td className="border border-neutral-300 px-2 py-1 tabular-nums">
                    {r.quant.outOf > 0 ? `${r.quant.scaledEstimate} (${r.quant.raw}/${r.quant.outOf})` : '—'}
                  </td>
                  <td className="border border-neutral-300 px-2 py-1 tabular-nums">{r.awa.selfScore ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </div>
  );
}
