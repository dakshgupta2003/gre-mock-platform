import { makeRng } from '@gen/rng.mjs';
import { generateQuantSection } from '@gen/section.mjs';
import { generateSentenceEquivalence } from '@gen/verbal/generate-se.mjs';
import { generateTextCompletion } from '@gen/verbal/generate-tc.mjs';
import { setLexicon } from '@gen/verbal/lexicon.mjs';
import { generateIssuePrompt } from '@gen/verbal/awa-prompts.mjs';
import lexicon from '@content/lexicon.json';
import bank from '@content/bank.json';
import type { Attempt, Passage, Question, Section, SectionKey, Tier } from '../types';
import { emptyResponse } from './grade';

setLexicon(lexicon);

const BANK = bank as unknown as {
  passages: Record<string, Passage>;
  questions: Question[];
  counts: { passages: number; questions: number; passagesWithQuestions: number };
};

/** Verbal section lengths and times, per the ETS structure table. */
const VERBAL_SPEC = {
  1: { questions: 12, minutes: 18 },
  2: { questions: 15, minutes: 23 },
} as const;

export interface BuildWarning { kind: string; detail: string }

/**
 * Build a verbal section.
 *
 * ETS says about half of the Verbal measure is passage-based. This app cannot
 * honour that yet: Reading Comprehension questions have to be written by hand
 * against each passage, and only a handful exist. The shortfall is reported as a
 * warning rather than hidden, and the remainder is filled with generated Text
 * Completion and Sentence Equivalence items, which are the two types that can be
 * generated with a provable single answer.
 */
function buildVerbalSection(
  seed: string,
  sectionNumber: 1 | 2,
  tier: Tier,
  usedRcIds: Set<string>,
  warnings: BuildWarning[],
): Section {
  const spec = VERBAL_SPEC[sectionNumber];
  const rng = makeRng(`${seed}:v${sectionNumber}:${tier}`);
  const wantRc = Math.round(spec.questions / 2);

  const rcPool = BANK.questions.filter((q) => q.type === 'reading_comprehension' && !usedRcIds.has(q.id));
  // Keep questions on the same passage together, as the real test does.
  const byPassage = new Map<string, Question[]>();
  for (const q of rcPool) {
    const key = q.passageId ?? '';
    if (!byPassage.has(key)) byPassage.set(key, []);
    byPassage.get(key)!.push(q);
  }
  const rcChosen: Question[] = [];
  for (const group of rng.shuffle([...byPassage.values()]) as Question[][]) {
    if (rcChosen.length >= wantRc) break;
    for (const q of group) {
      if (rcChosen.length >= wantRc) break;
      rcChosen.push(q);
      usedRcIds.add(q.id);
    }
  }

  if (rcChosen.length < wantRc) {
    warnings.push({
      kind: 'rc-shortfall',
      detail:
        `Verbal section ${sectionNumber} wanted ${wantRc} Reading Comprehension questions `
        + `and found ${rcChosen.length}. The remainder is Text Completion and Sentence Equivalence, `
        + `so this section is less passage-heavy than the real test. `
        + `${BANK.counts.passagesWithQuestions} of ${BANK.counts.passages} collected passages have questions written.`,
    });
  }

  const generated: Question[] = [];
  let i = 0;
  while (rcChosen.length + generated.length < spec.questions) {
    const difficulty: 'easy' | 'medium' | 'hard' = tier === 'hard'
      ? (rng() < 0.5 ? 'hard' : 'medium')
      : tier === 'easy' ? (rng() < 0.6 ? 'easy' : 'medium') : (rng() < 0.5 ? 'medium' : rng() < 0.5 ? 'easy' : 'hard');
    const makeSe = rng() < 0.45;
    const item = makeSe
      ? generateSentenceEquivalence({ seed: `${seed}-v${sectionNumber}-${i}`, difficulty })
      : generateTextCompletion({ seed: `${seed}-v${sectionNumber}-${i}`, difficulty });
    // Never place the same stem twice in one section.
    if (!generated.some((g) => g.stemHtml === item.stemHtml)) generated.push(item as Question);
    i++;
    if (i > 400) break;
  }

  const questions = [...rcChosen, ...rng.shuffle(generated)].slice(0, spec.questions)
    .map((q, idx) => ({ ...q, position: idx + 1 }));

  const passages: Record<string, Passage> = {};
  for (const q of questions) if (q.passageId) passages[q.passageId] = BANK.passages[q.passageId];

  return {
    sectionKey: `v${sectionNumber}` as SectionKey,
    measure: 'verbal',
    sectionNumber,
    tier,
    questionCount: questions.length,
    timeMinutes: spec.minutes,
    questions,
    passages,
  };
}

/**
 * Section order. Analytical Writing is always first; the four Verbal and
 * Quantitative sections may appear in any order after it. The two sections of a
 * measure keep their order relative to each other, because the second is the
 * adaptive one.
 */
export function sectionOrder(rng: { shuffle: <T>(a: T[]) => T[] }): SectionKey[] {
  const slots = rng.shuffle(['v1', 'v2', 'q1', 'q2'] as SectionKey[]);
  // Repair any ordering that puts a measure's second section before its first.
  const fixed = [...slots];
  const idx = (k: SectionKey) => fixed.indexOf(k);
  for (const [a, b] of [['v1', 'v2'], ['q1', 'q2']] as [SectionKey, SectionKey][]) {
    if (idx(a) > idx(b)) {
      const ia = idx(a), ib = idx(b);
      [fixed[ia], fixed[ib]] = [fixed[ib], fixed[ia]];
    }
  }
  return ['awa', ...fixed];
}

export interface BuiltAttempt { attempt: Attempt; warnings: BuildWarning[] }

/**
 * Build the whole attempt up front except the two second sections, whose
 * difficulty tier depends on performance and so is decided at delivery time.
 */
export function buildAttempt(seed: string): BuiltAttempt {
  const warnings: BuildWarning[] = [];
  const rng = makeRng(`attempt:${seed}`);
  const order = sectionOrder(rng);
  const usedRc = new Set<string>();

  const awaPrompt = generateIssuePrompt(rng);
  const sections: Record<string, Section> = {
    awa: {
      sectionKey: 'awa', measure: 'awa', sectionNumber: 1, tier: 'medium',
      questionCount: 1, timeMinutes: 30, questions: [],
      prompt: { id: awaPrompt.id, html: awaPrompt.html, instructionsHtml: awaPrompt.instructionsHtml },
    },
    v1: buildVerbalSection(seed, 1, 'medium', usedRc, warnings),
    q1: generateQuantSection({ seed, sectionNumber: 1, tier: 'medium' }) as Section,
  };

  const attempt: Attempt = {
    id: `attempt-${seed}`,
    kind: 'mock',
    seed,
    startedAt: Date.now(),
    status: 'in_progress',
    sectionOrder: order,
    currentIndex: 0,
    sections,
    sectionAttempts: {},
  };
  // Carry the RC ids already spent, so section 2 does not repeat them.
  (attempt as Attempt & { _usedRc?: string[] })._usedRc = [...usedRc];
  return { attempt, warnings };
}

/**
 * One section on its own, for practice.
 *
 * A full mock costs just under two hours, which is the wrong unit for daily
 * work: most practice is one timed section at a time. The section itself is
 * built by exactly the same code a mock uses, at the same length and on the same
 * clock, so a drill is not an easier variant of the real thing.
 *
 * Two things a mock decides for you are chosen here instead. Section length,
 * because both 12-question and 15-question sections occur on the test and either
 * is worth practising; and difficulty, because routing a second section from a
 * first makes no sense when there is only one.
 */
export interface PracticeSpec {
  measure: 'verbal' | 'quant' | 'awa';
  /** Which of the two real section lengths to deliver. Ignored for writing. */
  sectionNumber: 1 | 2;
  tier: Tier;
}

export function buildPracticeAttempt(seed: string, spec: PracticeSpec): BuiltAttempt {
  const warnings: BuildWarning[] = [];
  const rng = makeRng(`practice:${seed}`);

  let section: Section;
  if (spec.measure === 'awa') {
    const prompt = generateIssuePrompt(rng);
    section = {
      sectionKey: 'awa', measure: 'awa', sectionNumber: 1, tier: 'medium',
      questionCount: 1, timeMinutes: 30, questions: [],
      prompt: { id: prompt.id, html: prompt.html, instructionsHtml: prompt.instructionsHtml },
    };
  } else if (spec.measure === 'verbal') {
    section = buildVerbalSection(seed, spec.sectionNumber, spec.tier, new Set<string>(), warnings);
  } else {
    section = generateQuantSection({ seed, sectionNumber: spec.sectionNumber, tier: spec.tier }) as Section;
  }

  const key = section.sectionKey;
  const attempt: Attempt = {
    id: `practice-${seed}`,
    kind: 'practice',
    seed,
    startedAt: Date.now(),
    status: 'in_progress',
    sectionOrder: [key],
    currentIndex: 0,
    sections: { [key]: section },
    sectionAttempts: {},
  };
  return { attempt, warnings };
}

/** Build a second section once the first of that measure has been graded. */
export function buildSecondSection(
  attempt: Attempt,
  measure: 'verbal' | 'quant',
  tier: Tier,
  warnings: BuildWarning[],
): Section {
  const used = new Set((attempt as Attempt & { _usedRc?: string[] })._usedRc ?? []);
  if (measure === 'verbal') {
    const s = buildVerbalSection(attempt.seed, 2, tier, used, warnings);
    (attempt as Attempt & { _usedRc?: string[] })._usedRc = [...used];
    return s;
  }
  return generateQuantSection({ seed: attempt.seed, sectionNumber: 2, tier }) as Section;
}

export function newSectionAttempt(section: Section): import('../types').SectionAttempt {
  const now = Date.now();
  const states: Record<string, import('../types').QuestionState> = {};
  for (const q of section.questions) {
    states[q.id] = { response: emptyResponse(q), marked: false, visitCount: 0, msOnQuestion: 0 };
  }
  if (section.measure === 'awa') {
    states['essay'] = { response: { kind: 'essay', text: '' }, marked: false, visitCount: 0, msOnQuestion: 0 };
  }
  return {
    sectionKey: section.sectionKey,
    deliveredQuestionIds: section.questions.map((q) => q.id),
    tier: section.tier,
    startedAt: now,
    // Absolute deadline. Reloading the page cannot buy time.
    deadlineAt: now + section.timeMinutes * 60_000,
    states,
  };
}

export const BANK_COUNTS = BANK.counts;
