/**
 * Assemble a Quantitative Reasoning section.
 *
 * ETS publishes the section length (12 or 15 questions) and the four question
 * types, but not the exact per-section mix. The proportions below are an
 * approximation from the published question-type descriptions and the usual
 * shape of released material: roughly a third Quantitative Comparison, one Data
 * Interpretation set, and the balance problem solving. They sit in one place so
 * they can be corrected.
 */
import { makeRng } from './rng.mjs';
import { TEMPLATES, templatesFor } from './registry.mjs';
import { validateAll } from './validate.mjs';

export const SECTION_SPECS = {
  1: { questions: 12, minutes: 18 + 3 },   // quant section 1: 12 questions, 21 minutes
  2: { questions: 15, minutes: 26 },       // quant section 2: 15 questions, 26 minutes
};

const TARGET_MIX = {
  quantitative_comparison: 0.35,
  multiple_choice_single: 0.35,
  numeric_entry: 0.17,
  multiple_choice_multi: 0.13,
};

/**
 * Difficulty tiers mix difficulties rather than using one exclusively: a "hard"
 * GRE section is not made only of hard questions.
 */
const TIER_WEIGHTS = {
  easy:   { easy: 0.6, medium: 0.35, hard: 0.05 },
  medium: { easy: 0.3, medium: 0.5, hard: 0.2 },
  hard:   { easy: 0.1, medium: 0.4, hard: 0.5 },
};

function pickDifficulty(rng, tier) {
  const w = TIER_WEIGHTS[tier];
  const r = rng();
  if (r < w.easy) return 'easy';
  if (r < w.easy + w.medium) return 'medium';
  return 'hard';
}

/**
 * Build one section. `seed` makes the whole thing reproducible, which is how a
 * past attempt can be re-rendered without storing every question.
 */
export function generateQuantSection({ seed, sectionNumber = 1, tier = 'medium' }) {
  const spec = SECTION_SPECS[sectionNumber];
  if (!spec) throw new Error(`unknown quant section number ${sectionNumber}`);
  const rng = makeRng(`${seed}:q${sectionNumber}:${tier}`);

  const items = [];
  const usedTemplates = new Set();
  // Cap on Quantitative Comparison items whose answer is always D. Without it,
  // D reached 38% of all comparison keys in verification, which teaches the
  // wrong habit: on the real test D is roughly as common as A, B or C.
  const MAX_ALWAYS_D = 1;
  let alwaysDUsed = 0;

  // Exactly one Data Interpretation set per section, as on the real test.
  const diTemplate = TEMPLATES.find((t) => t.isSet);
  if (diTemplate) {
    const produced = diTemplate.gen(rng, pickDifficulty(rng, tier), rng.int(1, 1e9));
    items.push(...(Array.isArray(produced) ? produced : [produced]));
    usedTemplates.add(diTemplate.id);
  }

  const typeQuota = Object.fromEntries(
    Object.entries(TARGET_MIX).map(([type, frac]) => [type, Math.round(frac * (spec.questions - items.length))]),
  );

  let guard = 0;
  while (items.length < spec.questions) {
    if (++guard > 2000) throw new Error('could not fill section: not enough distinct templates');

    const difficulty = pickDifficulty(rng, tier);
    // Prefer a type that is still under quota.
    const wanted = Object.entries(typeQuota).filter(([, n]) => n > 0).map(([t]) => t);

    let pool = templatesFor({ difficulty }).filter((t) => !t.isSet && !usedTemplates.has(t.id));
    if (!pool.length) pool = TEMPLATES.filter((t) => !t.isSet && !usedTemplates.has(t.id));
    if (!pool.length) { usedTemplates.clear(); continue; }

    const t = rng.pick(pool);
    if (t.alwaysD && alwaysDUsed >= MAX_ALWAYS_D) { usedTemplates.add(t.id); continue; }

    let produced;
    try {
      produced = t.gen(rng, difficulty, rng.int(1, 1e9));
    } catch (err) {
      // A template that throws is a template bug. Surface it rather than
      // silently skipping, which would hide a wrong-answer defect.
      throw new Error(`template ${t.id} failed: ${err.message}`);
    }
    const produceds = Array.isArray(produced) ? produced : [produced];

    if (wanted.length && !produceds.some((p) => wanted.includes(p.type)) && guard < 1200) continue;

    for (const p of produceds) {
      if (items.length >= spec.questions) break;
      items.push(p);
      if (typeQuota[p.type] > 0) typeQuota[p.type] -= 1;
    }
    if (t.alwaysD) alwaysDUsed++;
    usedTemplates.add(t.id);
  }

  const section = {
    sectionKey: `q${sectionNumber}`,
    measure: 'quant',
    sectionNumber,
    tier,
    seed,
    questionCount: items.length,
    timeMinutes: sectionNumber === 1 ? 21 : 26,
    questions: items.map((q, i) => ({ ...q, position: i + 1, id: `${seed}-q${sectionNumber}-${i + 1}` })),
  };

  section.mix = items.reduce((acc, q) => {
    acc[q.type] = (acc[q.type] ?? 0) + 1;
    return acc;
  }, {});

  const errors = validateAll(section.questions);
  if (errors.length) {
    throw new Error(`generated section failed validation:\n  ${errors.join('\n  ')}`);
  }
  return section;
}
