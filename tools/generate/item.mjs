/**
 * Item builders. A template describes the maths; these functions build the
 * question object and compute the answer key from the same values, so the key
 * cannot disagree with the stem.
 *
 * This is the whole point of the template approach: the key is derived, never
 * authored, so a generated item cannot have a wrong answer the way an
 * LLM-generated one can.
 */
import { approxEq, round } from './rng.mjs';

export const QC_CHOICES = [
  { id: 'A', html: 'Quantity A is greater.' },
  { id: 'B', html: 'Quantity B is greater.' },
  { id: 'C', html: 'The two quantities are equal.' },
  { id: 'D', html: 'The relationship cannot be determined from the information given.' },
];

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function base(spec, extra) {
  return {
    measure: 'quant',
    templateId: spec.templateId,
    seed: spec.seed,
    difficulty: spec.difficulty,
    contentArea: spec.contentArea,
    calculatorAllowed: true,
    provenance: 'authored',
    license: 'owned',
    stemHtml: spec.stem,
    explanationHtml: spec.explanation,
    // An optional SVG diagram, built from the same values that render the stem.
    // Omitted rather than set to null when a template has no figure, so that an
    // item without one carries no empty field through the bundle.
    ...(spec.figure ? { figureSvg: spec.figure } : {}),
    ...extra,
  };
}

/**
 * Quantitative Comparison with a determinate answer. The comparison is done
 * here from the two numeric quantities, so A/B/C is computed, not asserted.
 */
export function qc(spec) {
  const { a, b } = spec;
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    throw new Error(`${spec.templateId}: non-finite quantity (A=${a}, B=${b})`);
  }
  const correct = approxEq(a, b) ? 'C' : a > b ? 'A' : 'B';
  return base(spec, {
    type: 'quantitative_comparison',
    stemHtml: spec.stem,
    quantityA: spec.quantityA,
    quantityB: spec.quantityB,
    choices: QC_CHOICES,
    answer: { correct },
    _derived: { a, b },
  });
}

/**
 * Quantitative Comparison whose answer is D. Indeterminacy must be *proved*,
 * not claimed: `witnesses` are two allowed assignments that produce different
 * orderings. A template that cannot produce them has a bug, and throwing here
 * is how that bug surfaces instead of shipping a wrong key.
 */
export function qcIndeterminate(spec) {
  const [w1, w2] = spec.witnesses;
  const ord = ({ a, b }) => (approxEq(a, b) ? 'C' : a > b ? 'A' : 'B');
  if (ord(w1) === ord(w2)) {
    throw new Error(
      `${spec.templateId}: claimed indeterminate but both witnesses give ${ord(w1)} ` +
      `(w1: A=${w1.a} B=${w1.b}; w2: A=${w2.a} B=${w2.b})`,
    );
  }
  return base(spec, {
    type: 'quantitative_comparison',
    quantityA: spec.quantityA,
    quantityB: spec.quantityB,
    choices: QC_CHOICES,
    answer: { correct: 'D' },
    _derived: { witnesses: spec.witnesses },
  });
}

/**
 * Dedupe distractors against the key and against each other, then top the list
 * up to `want` with plausible near-misses.
 *
 * Templates build distractors from specific wrong methods, and those methods
 * sometimes coincide with the right answer or with each other for particular
 * numbers. Throwing on that collision made whole seeds unusable; padding keeps
 * the item while preserving the meaningful distractors that survived.
 */
export function padDistractors(rng, correctValue, candidates, want = 4) {
  const key = (v) => (typeof v === 'number' ? round(v, 6) : String(v));
  const seen = new Set([key(correctValue)]);
  const out = [];
  for (const v of candidates) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'number' && !Number.isFinite(v)) continue;
    if (seen.has(key(v))) continue;
    seen.add(key(v));
    out.push(v);
    if (out.length === want) return out;
  }
  if (typeof correctValue !== 'number') return out;

  // Top up with scaled and offset near-misses, which are the shape of a
  // plausible arithmetic slip rather than obvious filler.
  const mag = Math.max(1, Math.abs(correctValue));
  const nudges = [2, -2, 0.5, 1.5, 3, -0.5, 10, 0.1];
  for (const f of nudges) {
    for (const cand of [round(correctValue * f, 6), round(correctValue + f * Math.max(1, Math.round(mag * 0.1)), 6)]) {
      if (!Number.isFinite(cand) || seen.has(key(cand))) continue;
      if (correctValue > 0 && cand < 0) continue;  // don't offer a negative where the quantity cannot be
      seen.add(key(cand));
      out.push(cand);
      if (out.length === want) return out;
    }
  }
  return out;
}

/** Multiple choice, one correct answer. Distractors are shuffled with the key. */
export function mcSingle(spec) {
  const { correctValue, distractors, format = String } = spec;
  const clean = padDistractors(spec.rng, correctValue, distractors, spec.choiceCount ? spec.choiceCount - 1 : 4);
  if (clean.length < 2) throw new Error(`${spec.templateId}: only ${clean.length} usable distractors`);
  const all = [correctValue, ...clean];
  const ordered = spec.rng.shuffle(all);
  const choices = ordered.map((v, i) => ({ id: LETTERS[i], html: format(v) }));
  const correct = LETTERS[ordered.findIndex((v) => v === correctValue)];
  return base(spec, {
    type: 'multiple_choice_single',
    choices,
    answer: { correct },
    _derived: { correctValue },
  });
}

/**
 * Multiple choice, select all that apply. Scored all-or-nothing, matching ETS:
 * every correct choice must be selected and no incorrect one.
 */
export function mcMulti(spec) {
  const { correctValues, distractors, format = String } = spec;
  const all = [...correctValues, ...distractors];
  const ordered = spec.rng.shuffle(all);
  const choices = ordered.map((v, i) => ({ id: LETTERS[i], html: format(v) }));
  const correct = correctValues
    .map((v) => LETTERS[ordered.findIndex((x) => x === v)])
    .sort();
  if (correct.some((c) => c === undefined)) {
    throw new Error(`${spec.templateId}: a correct value is missing from the choice list`);
  }
  return base(spec, {
    type: 'multiple_choice_multi',
    choices,
    answer: { correct },
    _derived: { correctValues },
  });
}

/** Numeric Entry: the test-taker types the number; there are no choices. */
export function numericEntry(spec) {
  const { value } = spec;
  if (!Number.isFinite(value)) throw new Error(`${spec.templateId}: non-finite answer ${value}`);
  return base(spec, {
    type: 'numeric_entry',
    choices: [],
    answer: {
      value: round(value, 6),
      tolerance: spec.tolerance ?? 0,
      unit: spec.unit ?? null,
      isFraction: Boolean(spec.isFraction),
    },
    _derived: { value },
  });
}
