import type { Attempt, Question, ScoreReport, SectionKey, Tier } from '../types';
import { isAnswered, isCorrect } from './grade';
import { SCALE_TABLE_VERSION, scaledEstimate } from './scaleTable';

/** Every delivered question paired with its state, across the whole attempt. */
export function deliveredQuestions(a: Attempt): { q: Question; sectionKey: SectionKey }[] {
  const out: { q: Question; sectionKey: SectionKey }[] = [];
  for (const key of a.sectionOrder) {
    const s = a.sections[key];
    if (!s || s.measure === 'awa') continue;
    for (const q of s.questions) out.push({ q, sectionKey: key });
  }
  return out;
}

export function buildReport(a: Attempt): ScoreReport {
  const rows = deliveredQuestions(a).map(({ q, sectionKey }) => {
    const st = a.sectionAttempts[sectionKey]?.states[q.id];
    return {
      q, sectionKey,
      correct: isCorrect(q, st?.response),
      ms: st?.msOnQuestion ?? 0,
      answered: isAnswered(st?.response),
      seen: (st?.visitCount ?? 0) > 0,
    };
  });

  const measureScore = (measure: 'verbal' | 'quant') => {
    const mine = rows.filter((r) => r.q.measure === measure);
    const raw = mine.filter((r) => r.correct).length;
    const outOf = mine.length || 1;
    // The tier that matters for the estimate is the one the last section of this
    // measure was delivered at, since that is what ETS's own scoring reflects.
    // In a mock that is always the second section; in a one-section drill it is
    // whichever section was drilled, which an earlier version missed by looking
    // only ever at v2/q2 and so reported every hard drill as medium.
    const prefix = measure === 'verbal' ? 'v' : 'q';
    const delivered = a.sectionOrder.filter((k) => k.startsWith(prefix) && a.sectionAttempts[k]);
    const last = delivered[delivered.length - 1];
    const tier: Tier = (last ? a.sectionAttempts[last].tier : 'medium') as Tier;
    return { raw, outOf: mine.length, tier, scaledEstimate: scaledEstimate(raw, outOf, tier) };
  };

  const group = (keyOf: (r: typeof rows[number]) => string) => {
    const m = new Map<string, { correct: number; total: number }>();
    for (const r of rows) {
      const k = keyOf(r);
      const cur = m.get(k) ?? { correct: 0, total: 0 };
      cur.total++;
      if (r.correct) cur.correct++;
      m.set(k, cur);
    }
    return [...m.entries()].sort((x, y) => y[1].total - x[1].total);
  };

  // Pacing flags. A question answered fast and wrong is a different problem from
  // one that ate four minutes and was still wrong, and both differ again from a
  // question time simply ran out on.
  //
  // The median is taken over questions actually worked on. An earlier version
  // included never-visited questions, whose time is zero, which dragged the
  // median down and then labelled every unreached question "rushed" - the one
  // thing it certainly was not.
  const worked = rows.filter((r) => r.seen && r.ms > 0);
  const medianMs = worked.length
    ? [...worked].sort((x, y) => x.ms - y.ms)[Math.floor(worked.length / 2)].ms
    : 0;

  const timing = rows.map((r) => {
    let flag: 'rushed' | 'stalled' | 'skipped' | undefined;
    if (!r.answered) flag = 'skipped';
    else if (!r.correct && medianMs > 0) {
      if (r.ms < medianMs * 0.4) flag = 'rushed';
      else if (r.ms > medianMs * 2) flag = 'stalled';
    }
    return { questionId: r.q.id, ms: r.ms, correct: r.correct, flag };
  });

  const essayText = a.essay?.text ?? '';

  return {
    attemptId: a.id,
    kind: a.kind,
    sectionsDelivered: a.sectionOrder.filter((k) => Boolean(a.sectionAttempts[k])),
    verbal: measureScore('verbal'),
    quant: measureScore('quant'),
    awa: { selfScore: null, wordCount: (essayText.match(/\S+/g) ?? []).length },
    byType: group((r) => r.q.type).map(([type, v]) => ({ type, ...v })),
    // Grouped two levels deep. The raw contentArea goes three deep
    // ("verbal.sentence-equivalence.enthusiasm"), which produces dozens of rows
    // of one or two questions each and tells you nothing.
    byContentArea: group((r) => r.q.contentArea.split('.').slice(0, 2).join('.'))
      .map(([area, v]) => ({ area, ...v })),
    timing,
    scaleTableVersion: SCALE_TABLE_VERSION,
  };
}

export const TYPE_LABELS: Record<string, string> = {
  reading_comprehension: 'Reading Comprehension',
  text_completion: 'Text Completion',
  sentence_equivalence: 'Sentence Equivalence',
  quantitative_comparison: 'Quantitative Comparison',
  multiple_choice_single: 'Multiple choice (one answer)',
  multiple_choice_multi: 'Multiple choice (one or more)',
  numeric_entry: 'Numeric Entry',
};

/**
 * Official Analytical Writing score-level descriptions are published by ETS and
 * are the right thing to self-score against. Paraphrased headlines only, with a
 * link to the source, since the full descriptions are ETS's text.
 *
 * ETS describes one level per whole point, but that is not the reported scale:
 * "The reported Analytical Writing score ranges from 0 to 6, in half-point
 * increments." So the descriptions below anchor the whole points, and a
 * half-point sits between two of them - see AWA_SCALE.
 */
export const AWA_LEVELS = [
  { score: 6, headline: 'Sustained, insightful analysis with compelling support and fluent control of language.' },
  { score: 5, headline: 'Generally thoughtful analysis, well-chosen support, and clear control of language.' },
  { score: 4, headline: 'Competent analysis with adequate support and generally clear expression.' },
  { score: 3, headline: 'Limited analysis, thin or faulty support, and problems that interfere with meaning.' },
  { score: 2, headline: 'Serious weaknesses in analysis and in the use of language.' },
  { score: 1, headline: 'Fundamental deficiencies in analysis and in control of language.' },
  { score: 0, headline: 'Off-topic, in a foreign language, or not an attempt at the assigned task.' },
];

/**
 * Every score the Analytical Writing measure can actually be reported as: 0 to 6
 * in half-point steps. Built high to low so it reads like the level list above.
 *
 * A half-point carries no description of its own, because ETS publishes none;
 * it means the response sits between the two whole levels it falls between,
 * which is what the UI says for it.
 */
export const AWA_SCALE: { score: number; headline: string }[] = Array.from({ length: 13 }, (_, i) => {
  const score = 6 - i * 0.5;
  const whole = AWA_LEVELS.find((l) => l.score === score);
  if (whole) return { score, headline: whole.headline };
  const lower = Math.floor(score);
  return { score, headline: `Between the level ${lower} and level ${lower + 1} descriptions.` };
});
