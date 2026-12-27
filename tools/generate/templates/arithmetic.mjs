/**
 * Arithmetic templates. Distractors are built from the specific mistakes a
 * test-taker actually makes (wrong base for a percentage, averaging the rates
 * instead of the times, dropping a unit conversion), not from random noise.
 */
import { qc, qcIndeterminate, mcSingle, mcMulti, numericEntry } from '../item.mjs';
import { round, isPrime, divisors, gcd, reduce, fracHtml } from '../rng.mjs';

const pct = (x) => `${round(x, 2)}%`;
const num = (x) => `${round(x, 2)}`;
const money = (x) => `$${round(x, 2).toFixed(2)}`;

export const arithmeticTemplates = [
  {
    id: 'arith.percent-change',
    contentArea: 'arithmetic.percents',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      const start = rng.int(4, 40) * 10;
      const pctChange = rng.pick([10, 15, 20, 25, 30, 40, 50]);
      const up = rng() < 0.5;
      const end = up ? start * (1 + pctChange / 100) : start * (1 - pctChange / 100);
      const answer = round(end, 2);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `The price of an item is ${money(start)}. The price ${up ? 'increases' : 'decreases'} by ${pctChange}%. What is the new price?`,
        correctValue: answer,
        distractors: [
          round(up ? start * (1 - pctChange / 100) : start * (1 + pctChange / 100), 2), // wrong direction
          round(start + (up ? pctChange : -pctChange), 2),                              // treated % as dollars
          round(start * (up ? 1 + pctChange / 10 : 1 - pctChange / 10), 2),             // misplaced decimal
          round(start * pctChange / 100, 2),                                            // gave the change, not the total
        ],
        format: money,
        explanation: `A ${pctChange}% ${up ? 'increase' : 'decrease'} multiplies the price by ${up ? 1 + pctChange / 100 : 1 - pctChange / 100}. So ${money(start)} &times; ${up ? 1 + pctChange / 100 : 1 - pctChange / 100} = ${money(answer)}. The common trap is adding ${pctChange} dollars instead of ${pctChange} percent.`,
      });
    },
  },

  {
    id: 'arith.successive-percent',
    contentArea: 'arithmetic.percents',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const p1 = rng.pick([10, 20, 25, 30]);
      const p2 = rng.pick([10, 20, 25, 30]);
      const net = round((1 + p1 / 100) * (1 - p2 / 100) * 100 - 100, 2);
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `A quantity is increased by ${p1}% and the result is then decreased by ${p2}%. The net change is a ${net >= 0 ? 'increase' : 'decrease'} of what percent? (Enter the magnitude, to the nearest hundredth.)`,
        value: Math.abs(net),
        unit: 'percent',
        explanation: `Successive percent changes multiply, they do not add. The factor is (1 + ${p1}/100)(1 &minus; ${p2}/100) = ${round((1 + p1 / 100) * (1 - p2 / 100), 4)}, a net ${net >= 0 ? 'increase' : 'decrease'} of ${Math.abs(net)}%. Adding ${p1} &minus; ${p2} = ${p1 - p2} is the standard error.`,
      });
    },
  },

  {
    id: 'arith.ratio-split',
    contentArea: 'arithmetic.ratios',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      let [r1, r2] = [rng.int(1, 7), rng.int(1, 7)];
      if (gcd(r1, r2) !== 1) r2 = r2 + 1;
      const unit = rng.int(4, 25);
      const total = (r1 + r2) * unit;
      const larger = Math.max(r1, r2) * unit;
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `A sum of ${total} is divided between two people in the ratio ${r1} : ${r2}. How much does the person with the larger share receive?`,
        value: larger,
        explanation: `The ratio splits the sum into ${r1} + ${r2} = ${r1 + r2} equal parts, so each part is ${total} &divide; ${r1 + r2} = ${unit}. The larger share is ${Math.max(r1, r2)} parts, which is ${Math.max(r1, r2)} &times; ${unit} = ${larger}.`,
      });
    },
  },

  {
    id: 'arith.average-missing',
    contentArea: 'arithmetic.statistics',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      const n = rng.int(4, 6);
      const target = rng.int(10, 40);
      const known = Array.from({ length: n - 1 }, () => rng.int(5, 60));
      const missing = target * n - known.reduce((a, b) => a + b, 0);
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `The average (arithmetic mean) of ${n} numbers is ${target}. ${n - 1} of the numbers are ${known.join(', ')}. What is the remaining number?`,
        value: missing,
        explanation: `If the mean of ${n} numbers is ${target}, their total is ${n} &times; ${target} = ${n * target}. The ${n - 1} known numbers sum to ${known.reduce((a, b) => a + b, 0)}, so the remaining number is ${n * target} &minus; ${known.reduce((a, b) => a + b, 0)} = ${missing}.`,
      });
    },
  },

  {
    id: 'arith.remainder-cycle',
    contentArea: 'arithmetic.number-properties',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const base = rng.pick([2, 3, 7, 8, 9]);
      const mod = rng.pick([5, 10]);
      const exp = rng.int(12, 60);
      let r = 1;
      for (let i = 0; i < exp; i++) r = (r * base) % mod;
      const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x < mod && x !== r);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `What is the remainder when ${base}<sup>${exp}</sup> is divided by ${mod}?`,
        correctValue: r,
        distractors: rng.shuffle(pool).slice(0, 4),
        format: num,
        explanation: `The units behaviour of powers of ${base} modulo ${mod} repeats in a cycle. Computing ${base}<sup>${exp}</sup> mod ${mod} by following that cycle gives ${r}. You never need the full value of ${base}<sup>${exp}</sup>, which is the point of the question.`,
      });
    },
  },

  {
    id: 'arith.divisor-count',
    contentArea: 'arithmetic.number-properties',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const n = rng.pick([36, 48, 60, 72, 84, 90, 96, 120, 144, 180, 200, 210]);
      const d = divisors(n).length;
      const pool = [d - 3, d - 2, d - 1, d + 1, d + 2, d + 3, d + 4].filter((x) => x > 0 && x !== d);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `How many positive integers are divisors of ${n}?`,
        correctValue: d,
        distractors: rng.shuffle(pool).slice(0, 4),
        format: num,
        explanation: `Write ${n} as a product of prime powers, then the number of divisors is the product of (each exponent + 1). For ${n} this gives ${d}. Listing divisors by hand works too but is slower and easy to get wrong by forgetting 1 or ${n} itself.`,
      });
    },
  },

  {
    id: 'arith.fraction-compare',
    contentArea: 'arithmetic.fractions',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      const [n1, d1] = [rng.int(2, 11), rng.int(3, 13)];
      let [n2, d2] = [rng.int(2, 11), rng.int(3, 13)];
      // Deliberately produce an equal pair about a third of the time, as an
      // equivalent fraction. Without this, answer C almost never comes up and
      // a test-taker learns to stop considering it.
      if (rng() < 0.33) {
        const k = rng.int(2, 4);
        [n2, d2] = [n1 * k, d1 * k];
      }
      return qc({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: '',
        quantityA: fracHtml(n1, d1),
        quantityB: fracHtml(n2, d2),
        a: n1 / d1,
        b: n2 / d2,
        explanation: `Cross-multiply: ${n1} &times; ${d2} = ${n1 * d2} and ${n2} &times; ${d1} = ${n2 * d1}. ${n1 * d2 === n2 * d1 ? 'They are equal, so the fractions are equal.' : `Since ${n1 * d2} ${n1 * d2 > n2 * d1 ? '>' : '<'} ${n2 * d1}, Quantity ${n1 * d2 > n2 * d1 ? 'A' : 'B'} is greater.`} Cross-multiplication is safe here because both denominators are positive.`,
      });
    },
  },

  {
    id: 'arith.exponent-unknown-sign',
    alwaysD: true,
    contentArea: 'arithmetic.number-properties',
    difficulty: 'hard',
    gen(rng, difficulty, seed) {
      // x is only constrained to be non-zero, so x^2 vs x^3 is genuinely
      // indeterminate. The two witnesses prove it.
      const k = rng.int(2, 5);
      return qcIndeterminate({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `<em>x</em> is a nonzero number.`,
        quantityA: `<em>x</em><sup>${2 * k}</sup>`,
        quantityB: `<em>x</em><sup>${2 * k + 1}</sup>`,
        witnesses: [
          { a: 2 ** (2 * k), b: 2 ** (2 * k + 1) },       // x = 2 -> B greater
          { a: (-2) ** (2 * k), b: (-2) ** (2 * k + 1) },  // x = -2 -> A greater
        ],
        explanation: `Nothing fixes the sign of <em>x</em>. If <em>x</em> = 2, then <em>x</em><sup>${2 * k}</sup> = ${2 ** (2 * k)} and <em>x</em><sup>${2 * k + 1}</sup> = ${2 ** (2 * k + 1)}, so B is greater. If <em>x</em> = &minus;2, the even power stays positive (${(-2) ** (2 * k)}) while the odd power turns negative (${(-2) ** (2 * k + 1)}), so A is greater. Two allowed values give opposite orderings, so the relationship cannot be determined. Assuming <em>x</em> is positive is the trap.`,
      });
    },
  },

  {
    id: 'arith.work-rate',
    contentArea: 'arithmetic.rates',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const t1 = rng.pick([2, 3, 4, 6, 8, 12]);
      const t2 = rng.pick([3, 4, 6, 8, 12, 24].filter((x) => x !== t1));
      const together = 1 / (1 / t1 + 1 / t2);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `Machine A can complete a job alone in ${t1} hours. Machine B can complete the same job alone in ${t2} hours. Working together at these constant rates, how many hours do they take to complete the job?`,
        correctValue: round(together, 3),
        distractors: [
          round((t1 + t2) / 2, 3),      // averaged the times
          round(t1 + t2, 3),            // added the times
          round(Math.abs(t1 - t2), 3),  // subtracted
          round(together * 2, 3),       // doubled
        ].filter((x, i, a) => a.indexOf(x) === i && Math.abs(x - round(together, 3)) > 1e-9).slice(0, 4),
        format: num,
        explanation: `Add rates, not times. A works at 1/${t1} of the job per hour and B at 1/${t2}, so together they do 1/${t1} + 1/${t2} = ${fracHtml(t1 + t2, t1 * t2)} per hour. The time is the reciprocal: ${round(together, 3)} hours. Averaging ${t1} and ${t2} is the classic mistake.`,
      });
    },
  },

  {
    id: 'arith.compound-interest',
    contentArea: 'arithmetic.percents',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const p = rng.int(1, 20) * 500;
      const r = rng.pick([4, 5, 6, 8, 10]);
      const n = rng.int(2, 3);
      const amount = p * (1 + r / 100) ** n;
      const simple = p * (1 + (r / 100) * n);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `${money(p)} is invested at ${r}% annual interest, compounded annually. What is the value of the investment after ${n} years?`,
        correctValue: round(amount, 2),
        distractors: [
          round(simple, 2),                       // simple interest
          round(amount - p, 2),                   // interest only
          round(p * (1 + r / 100), 2),            // one year only
          round(p * (1 + (r * n) / 100) * 1.01, 2),
        ].filter((x, i, a) => a.indexOf(x) === i && Math.abs(x - round(amount, 2)) > 1e-9).slice(0, 4),
        format: money,
        explanation: `Compounding multiplies by (1 + ${r}/100) once per year: ${money(p)} &times; ${round((1 + r / 100) ** n, 6)} = ${money(round(amount, 2))}. Simple interest would give ${money(round(simple, 2))}, which is the distractor to watch for.`,
      });
    },
  },

  {
    id: 'arith.prime-select',
    contentArea: 'arithmetic.number-properties',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const primes = rng.shuffle([11, 13, 17, 19, 23, 29, 31, 37, 41, 43]).slice(0, rng.int(2, 3));
      const composites = rng.shuffle([21, 27, 33, 35, 39, 49, 51, 57, 91, 87]).slice(0, 6 - primes.length);
      return mcMulti({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: 'Select <strong>all</strong> of the following that are prime numbers.',
        correctValues: primes,
        distractors: composites,
        format: num,
        explanation: `A prime has exactly two positive divisors. ${primes.sort((a, b) => a - b).join(', ')} ${primes.length > 1 ? 'are prime' : 'is prime'}. The others factor: ${composites.sort((a, b) => a - b).map((c) => `${c} = ${divisors(c)[1]} &times; ${c / divisors(c)[1]}`).join(', ')}. Note that 91 = 7 &times; 13 and 87 = 3 &times; 29 both look prime at a glance.`,
      });
    },
  },
];
