/**
 * Algebra templates. Integer-friendly by construction: coefficients are chosen
 * so solutions come out exact, because a GRE answer choice is never 3.714285714.
 */
import { qc, qcIndeterminate, mcSingle, mcMulti, numericEntry } from '../item.mjs';
import { round, fracHtml, reduce, coef, addend } from '../rng.mjs';

const num = (x) => `${round(x, 3)}`;

export const algebraTemplates = [
  {
    id: 'alg.linear-solve',
    contentArea: 'algebra.linear-equations',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      const x = rng.int(-9, 9) || 3;
      const a = rng.int(2, 9) * rng.sign();
      const b = rng.int(-15, 15);
      const c = a * x + b;
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `If ${coef(a)}${addend(b)} = ${c}, what is the value of <em>x</em>?`,
        value: x,
        explanation: `Subtract ${b >= 0 ? b : `(${b})`} from both sides: ${a}<em>x</em> = ${c - b}. Divide by ${a}: <em>x</em> = ${x}.`,
      });
    },
  },

  {
    id: 'alg.two-equations',
    contentArea: 'algebra.systems',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const x = rng.int(-8, 8), y = rng.int(-8, 8);
      const [a, b, c, d] = [rng.int(1, 6), rng.int(1, 6), rng.int(1, 6), rng.int(1, 6)];
      if (a * d - b * c === 0) return this.gen(rng, difficulty, seed); // degenerate system
      const e = a * x + b * y, f = c * x + d * y;
      const target = rng.pick(['x', 'y', 'x+y']);
      const value = target === 'x' ? x : target === 'y' ? y : x + y;
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `If ${coef(a)} + ${coef(b, 'y')} = ${e} and ${coef(c)} + ${coef(d, 'y')} = ${f}, what is the value of ${target === 'x+y' ? '<em>x</em> + <em>y</em>' : `<em>${target}</em>`}?`,
        value,
        explanation: `Eliminate one variable: multiplying the first equation by ${d} and the second by ${b} and subtracting removes <em>y</em>, giving <em>x</em> = ${x}. Substituting back gives <em>y</em> = ${y}. So ${target === 'x+y' ? `<em>x</em> + <em>y</em> = ${value}` : `<em>${target}</em> = ${value}`}.${target === 'x+y' ? ' When a question asks only for <em>x</em> + <em>y</em>, adding the two equations sometimes gets there in one step.' : ''}`,
      });
    },
  },

  {
    id: 'alg.quadratic-roots',
    contentArea: 'algebra.quadratics',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const r1 = rng.int(-9, 9), r2 = rng.int(-9, 9);
      const b = -(r1 + r2), c = r1 * r2;
      const roots = [...new Set([r1, r2])].sort((p, q) => p - q);
      const distractPool = [-b, b, c, -c, r1 + r2, r1 * r2, r1 + 1, r2 - 1]
        .filter((v) => !roots.includes(v));
      return mcMulti({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `Select <strong>all</strong> values of <em>x</em> that satisfy <em>x</em><sup>2</sup>${addend(b, '<em>x</em>')}${addend(c)} = 0.`,
        correctValues: roots,
        distractors: [...new Set(distractPool)].slice(0, 6 - roots.length),
        format: num,
        explanation: `Factor: <em>x</em><sup>2</sup>${addend(b, '<em>x</em>')}${addend(c)} = (<em>x</em> ${-r1 >= 0 ? '+' : '&minus;'} ${Math.abs(r1)})(<em>x</em> ${-r2 >= 0 ? '+' : '&minus;'} ${Math.abs(r2)}). Setting each factor to zero gives <em>x</em> = ${roots.join(' and <em>x</em> = ')}. ${roots.length === 1 ? 'The two factors are identical here, so there is a single repeated root.' : 'Both roots must be selected; this is scored all-or-nothing.'}`,
      });
    },
  },

  {
    id: 'alg.inequality-range',
    contentArea: 'algebra.inequalities',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      // Dividing an inequality by a negative number flips it. That is the
      // entire content of this item.
      const a = -rng.int(2, 7);
      const b = rng.int(-10, 10);
      const c = a * rng.int(-6, 6) + b;
      const bound = (c - b) / a;
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `If ${coef(a)}${addend(b)} &gt; ${c}, which of the following describes all possible values of <em>x</em>?`,
        correctValue: `x < ${round(bound, 3)}`,
        distractors: [
          `x > ${round(bound, 3)}`,
          `x < ${round(-bound, 3)}`,
          `x > ${round(-bound, 3)}`,
          `x < ${round(bound + 1, 3)}`,
        ].filter((v, i, arr) => arr.indexOf(v) === i && v !== `x < ${round(bound, 3)}`).slice(0, 4),
        format: (v) => `<em>${String(v).replace('x', 'x</em>').replace('<', '&lt;').replace('>', '&gt;')}`.replace('<em>', '<em>'),
        explanation: `Subtract ${b} to get ${coef(a)} &gt; ${c - b}. Dividing by ${a}, which is negative, reverses the inequality: <em>x</em> &lt; ${round(bound, 3)}. Forgetting to flip the sign is the single most common error on this question type.`,
      });
    },
  },

  {
    id: 'alg.function-eval',
    contentArea: 'algebra.functions',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      const [a, b, c] = [rng.int(1, 5), rng.int(-7, 7), rng.int(-9, 9)];
      const k = rng.int(-5, 5);
      const f = (t) => a * t * t + b * t + c;
      const value = f(k);
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `If <em>f</em>(<em>x</em>) = ${a === 1 ? '' : a}<em>x</em><sup>2</sup>${addend(b, '<em>x</em>')}${addend(c)}, what is the value of <em>f</em>(${k})?`,
        value,
        explanation: `Substitute <em>x</em> = ${k}: ${a === 1 ? '' : a}(${k})<sup>2</sup>${addend(b, `(${k})`)}${addend(c)} = ${a * k * k}${addend(b * k)}${addend(c)} = ${value}.${k < 0 ? ` Watch the sign when squaring a negative: (${k})<sup>2</sup> = ${k * k}.` : ''}`,
      });
    },
  },

  {
    id: 'alg.line-slope',
    contentArea: 'algebra.coordinate-geometry',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      let x1 = rng.int(-8, 8), x2 = rng.int(-8, 8);
      if (x1 === x2) x2 = x1 + rng.int(1, 4);
      const y1 = rng.int(-8, 8), y2 = rng.int(-8, 8);
      const [sn, sd] = reduce(y2 - y1, x2 - x1);
      const slope = (y2 - y1) / (x2 - x1);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `In the <em>xy</em>-plane, what is the slope of the line through the points (${x1}, ${y1}) and (${x2}, ${y2})?`,
        correctValue: round(slope, 4),
        distractors: [
          round((x2 - x1) / (y2 - y1 || 1), 4),   // inverted
          round(-slope, 4),                        // sign error
          round((y2 + y1) / (x2 + x1 || 1), 4),    // added instead of subtracted
          round(slope + 1, 4),
        ].filter((v, i, arr) => Number.isFinite(v) && arr.indexOf(v) === i && Math.abs(v - round(slope, 4)) > 1e-9).slice(0, 4),
        format: (v) => (Number.isInteger(v) ? `${v}` : `${v}`),
        explanation: `Slope is the change in <em>y</em> over the change in <em>x</em>: (${y2} &minus; ${y1}) / (${x2} &minus; ${x1}) = ${y2 - y1}/${x2 - x1} = ${sd === 1 ? sn : `${sn}/${sd}`}. Inverting the fraction gives the reciprocal, a distractor above.`,
      });
    },
  },

  {
    id: 'alg.absolute-value',
    contentArea: 'algebra.absolute-value',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const c = rng.int(1, 9), k = rng.int(1, 12);
      const sols = [k - c, -k - c].sort((a, b) => a - b);
      const pool = [k, -k, k + c, -k + c, c - k, 0].filter((v) => !sols.includes(v));
      return mcMulti({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `Select <strong>all</strong> values of <em>x</em> for which |<em>x</em> + ${c}| = ${k}.`,
        correctValues: sols,
        distractors: [...new Set(pool)].slice(0, 4),
        format: num,
        explanation: `An absolute value equation splits into two cases. <em>x</em> + ${c} = ${k} gives <em>x</em> = ${k - c}, and <em>x</em> + ${c} = &minus;${k} gives <em>x</em> = ${-k - c}. Both are solutions; solving only the positive case is the usual omission.`,
      });
    },
  },

  {
    id: 'alg.qc-expression-unknown',
    alwaysD: true,
    contentArea: 'algebra.inequalities',
    difficulty: 'hard',
    gen(rng, difficulty, seed) {
      // Constraint x > 0 does not pin down whether x is above or below 1,
      // which is what decides x vs x^2.
      return qcIndeterminate({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `<em>x</em> &gt; 0`,
        quantityA: '<em>x</em>',
        quantityB: '<em>x</em><sup>2</sup>',
        witnesses: [
          { a: 0.5, b: 0.25 },  // 0 < x < 1 -> A greater
          { a: 3, b: 9 },        // x > 1 -> B greater
        ],
        explanation: `Positivity is not enough. For <em>x</em> = 0.5, <em>x</em><sup>2</sup> = 0.25, so A is greater. For <em>x</em> = 3, <em>x</em><sup>2</sup> = 9, so B is greater. Squaring only increases a number when it is greater than 1, and the constraint allows both sides of 1, so the relationship cannot be determined. Testing only integers is what hides this.`,
      });
    },
  },

  {
    id: 'alg.qc-linear-determined',
    contentArea: 'algebra.linear-equations',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const x = rng.int(-7, 7) || 2;
      const a = rng.int(2, 8), b = rng.int(-10, 10);
      const rhs = a * x + b;
      // One time in three, set the comparison value equal to the solution so
      // that C is a live answer rather than a decoration.
      const k = rng() < 0.33 ? x : rng.int(-6, 6);
      return qc({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `${coef(a)}${addend(b)} = ${rhs}`,
        quantityA: '<em>x</em>',
        quantityB: `${k}`,
        a: x,
        b: k,
        explanation: `Solve first: ${coef(a)} = ${rhs - b}, so <em>x</em> = ${x}. Comparing ${x} with ${k}: ${x === k ? 'they are equal' : `${x} ${x > k ? '>' : '<'} ${k}, so Quantity ${x > k ? 'A' : 'B'} is greater`}. The equation fully determines <em>x</em>, so D is wrong here however tempting an unknown looks.`,
      });
    },
  },

  {
    id: 'alg.exponent-rules',
    contentArea: 'algebra.exponents',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const base = rng.pick([2, 3, 5]);
      const p = rng.int(3, 9), q = rng.int(2, 6);
      const value = base ** (p - q);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `What is the value of ${base}<sup>${p}</sup> &divide; ${base}<sup>${q}</sup>?`,
        correctValue: value,
        distractors: [
          base ** (p + q),
          base ** (p * q) > 1e12 ? base ** (p - q) + base : base ** (p * q),
          base ** p - base ** q,
          round(p / q, 3),
        ].filter((v, i, arr) => Number.isFinite(v) && arr.indexOf(v) === i && v !== value).slice(0, 4),
        format: num,
        explanation: `Dividing powers of the same base subtracts the exponents: ${base}<sup>${p}</sup> &divide; ${base}<sup>${q}</sup> = ${base}<sup>${p} &minus; ${q}</sup> = ${base}<sup>${p - q}</sup> = ${value}. Dividing the exponents (${p} &divide; ${q}) is the error to avoid.`,
      });
    },
  },
];
