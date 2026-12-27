/**
 * Data analysis templates: statistics, counting, probability, and Data
 * Interpretation sets built on locally generated tables.
 *
 * DI sets are generated rather than sourced because the numbers in a table are
 * not copyrightable but the presentation is, and generating them lets the
 * difficulty be tuned.
 */
import { qc, qcIndeterminate, mcSingle, mcMulti, numericEntry } from '../item.mjs';
import { round, nCr, nPr, factorial, reduce, fracHtml } from '../rng.mjs';

const num = (x) => `${round(x, 4)}`;
const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

export const dataAnalysisTemplates = [
  {
    id: 'data.mean-vs-median',
    contentArea: 'data-analysis.statistics',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      // A long right tail pulls the mean above the median. Generated so the
      // two are never equal, which would make A/B/C ambiguous to a reader.
      const base = Array.from({ length: 6 }, () => rng.int(200, 260));
      // The tail must go either way. A high outlier pulls the mean above the
      // median; a low one pulls it below. Fixing the direction made the key
      // always A, which is exactly the habit this item should not teach.
      const highTail = rng() < 0.5;
      const outlier = highTail ? rng.int(800, 2000) : rng.int(1, 60);
      const set = [...base, outlier];
      const mu = mean(set), med = median(set);
      if (Math.abs(mu - med) < 1e-9) return this.gen(rng, difficulty, seed);
      const meanFirst = rng() < 0.5;
      return qc({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `List <em>L</em> consists of the numbers ${set.join(', ')}.`,
        quantityA: meanFirst ? 'The average (arithmetic mean) of the numbers in <em>L</em>' : 'The median of the numbers in <em>L</em>',
        quantityB: meanFirst ? 'The median of the numbers in <em>L</em>' : 'The average (arithmetic mean) of the numbers in <em>L</em>',
        a: meanFirst ? mu : med,
        b: meanFirst ? med : mu,
        explanation: `The mean is the sum divided by ${set.length}, which is ${round(mu, 3)}. Sorting gives ${[...set].sort((a, b) => a - b).join(', ')}, so the median is ${med}. Since the mean is ${mu > med ? 'greater' : 'less'} than the median, Quantity ${(mu > med) === meanFirst ? 'A' : 'B'} is greater. The single ${highTail ? 'large' : 'small'} value ${outlier} drags the mean ${highTail ? 'up' : 'down'} but barely moves the median, which is the whole idea being tested.`,
      });
    },
  },

  {
    id: 'data.weighted-average',
    contentArea: 'data-analysis.statistics',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const n1 = rng.int(5, 30), n2 = rng.int(5, 30);
      const a1 = rng.int(50, 95), a2 = rng.int(50, 95);
      const w = (n1 * a1 + n2 * a2) / (n1 + n2);
      const plain = (a1 + a2) / 2;
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `One class of ${n1} students has an average score of ${a1}. Another class of ${n2} students has an average score of ${a2}. What is the average score of all ${n1 + n2} students combined?`,
        correctValue: round(w, 3),
        distractors: [
          round(plain, 3),
          round(a1 + a2, 3),
          round(Math.abs(a1 - a2), 3),
          round(w + 1, 3),
        ].filter((v, i, arr) => arr.indexOf(v) === i && Math.abs(v - round(w, 3)) > 1e-9).slice(0, 4),
        format: num,
        explanation: `Weight by group size, do not average the averages. Total points are ${n1} &times; ${a1} + ${n2} &times; ${a2} = ${n1 * a1 + n2 * a2}, over ${n1 + n2} students, giving ${round(w, 3)}. The plain average of ${a1} and ${a2} is ${round(plain, 3)}, which is only correct when the groups are the same size.`,
      });
    },
  },

  {
    id: 'data.probability-simple',
    contentArea: 'data-analysis.probability',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      const red = rng.int(2, 9), blue = rng.int(2, 9), green = rng.int(1, 6);
      const total = red + blue + green;
      // Choices are exact reduced fractions rendered as strings. An earlier
      // version stored floats and re-derived the fraction for display, which
      // was lossy: two distinct values could render identically.
      const frac = (n, d) => { const [a, b] = reduce(n, d); return fracHtml(a, b); };
      const correct = frac(red, total);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `A bag contains ${red} red marbles, ${blue} blue marbles, and ${green} green marbles. One marble is drawn at random. What is the probability that it is red?`,
        correctValue: correct,
        distractors: [
          frac(red, blue + green),
          frac(blue, total),
          frac(blue + green, total),
          frac(red, total - 1),
          frac(green, total),
        ],
        format: (v) => v,
        explanation: `There are ${total} marbles in total and ${red} are red, so the probability is ${red}/${total} = ${correct}. Dividing by the number of non-red marbles (${blue + green}) instead of the total is the usual slip, and gives ${frac(red, blue + green)}.`,
      });
    },
  },

  {
    id: 'data.combinations',
    contentArea: 'data-analysis.counting',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const n = rng.int(5, 10), r = rng.int(2, Math.min(4, n - 1));
      const comb = nCr(n, r), perm = nPr(n, r);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `A committee of ${r} people is to be chosen from a group of ${n} people. How many different committees are possible?`,
        correctValue: comb,
        distractors: [
          perm,            // order mattered - the key distractor
          n * r,
          factorial(r),
          comb + n,
        ].filter((v, i, arr) => arr.indexOf(v) === i && v !== comb).slice(0, 4),
        format: num,
        explanation: `A committee is unordered, so this is a combination: C(${n}, ${r}) = ${n}! / (${r}! &times; ${n - r}!) = ${comb}. If order mattered it would be P(${n}, ${r}) = ${perm}, which is the distractor to reject. The word "committee" is the signal that order is irrelevant.`,
      });
    },
  },

  {
    id: 'data.sets-overlap',
    contentArea: 'data-analysis.sets',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const total = rng.int(40, 120);
      const a = rng.int(15, total - 10);
      const b = rng.int(15, total - 10);
      const neither = rng.int(0, Math.max(0, total - Math.max(a, b)));
      const both = a + b + neither - total;
      if (both < 0 || both > Math.min(a, b)) return this.gen(rng, difficulty, seed);
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `In a group of ${total} people, ${a} play tennis, ${b} play chess, and ${neither} play neither. How many play both tennis and chess?`,
        value: both,
        explanation: `By inclusion-exclusion, the number playing at least one is ${total} &minus; ${neither} = ${total - neither}. That equals ${a} + ${b} &minus; both, so both = ${a} + ${b} &minus; ${total - neither} = ${both}. Forgetting to subtract the "neither" group first is the common error.`,
      });
    },
  },

  {
    id: 'data.standard-deviation-compare',
    contentArea: 'data-analysis.statistics',
    difficulty: 'hard',
    gen(rng, difficulty, seed) {
      // Same mean, different spread. No computation needed if you understand
      // what standard deviation measures.
      const c = rng.int(20, 60);
      const d1 = rng.int(1, 4), d2 = d1 + rng.int(2, 6);
      // Which list spreads wider must vary, or the key is always B and the
      // item stops testing anything.
      const wideFirst = rng() < 0.5;
      const [spreadA, spreadB] = wideFirst ? [d2, d1] : [d1, d2];
      const setA = [c - spreadA, c, c + spreadA];
      const setB = [c - spreadB, c, c + spreadB];
      const sd = (xs) => {
        const m = mean(xs);
        return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / xs.length);
      };
      return qc({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `List <em>P</em> consists of ${setA.join(', ')}. List <em>Q</em> consists of ${setB.join(', ')}.`,
        quantityA: 'The standard deviation of list <em>P</em>',
        quantityB: 'The standard deviation of list <em>Q</em>',
        a: sd(setA),
        b: sd(setB),
        explanation: `Both lists have the same mean, ${c}, and the same number of terms, so only the spread differs. <em>P</em> deviates by at most ${spreadA} from the mean while <em>Q</em> deviates by up to ${spreadB}, so ${spreadA > spreadB ? '<em>P</em>' : '<em>Q</em>'} has the larger standard deviation and Quantity ${spreadA > spreadB ? 'A' : 'B'} is greater. No arithmetic is needed; the equal means make this a pure spread comparison.`,
      });
    },
  },

  {
    id: 'data.normal-distribution',
    contentArea: 'data-analysis.distributions',
    difficulty: 'hard',
    gen(rng, difficulty, seed) {
      const mu = rng.int(50, 150), sigma = rng.int(4, 20);
      // GRE uses the 68-95-99.7 approximation, stated in ETS's own materials
      // as roughly 68% within one SD and 95% within two.
      const k = rng.pick([1, 2]);
      const inside = k === 1 ? 68 : 95;
      const above = round((100 - inside) / 2, 2);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `A quantity is normally distributed with mean ${mu} and standard deviation ${sigma}. Approximately what percent of the distribution lies above ${mu + k * sigma}?`,
        correctValue: above,
        distractors: [
          inside,
          round(100 - inside, 2),
          round(inside / 2, 2),
          round(above * 2, 2),
        ].filter((v, i, arr) => arr.indexOf(v) === i && Math.abs(v - above) > 1e-9).slice(0, 4),
        format: (v) => `${v}%`,
        explanation: `${mu + k * sigma} is exactly ${k} standard deviation${k > 1 ? 's' : ''} above the mean. About ${inside}% of a normal distribution lies within ${k} standard deviation${k > 1 ? 's' : ''} of the mean, leaving ${100 - inside}% split between the two tails. Half of that, about ${above}%, lies above. Reporting ${100 - inside}% forgets that the question asks for one tail only.`,
      });
    },
  },

  {
    id: 'data.interpretation-set',
    contentArea: 'data-analysis.interpretation',
    difficulty: 'medium',
    isSet: true,
    gen(rng, difficulty, seed) {
      const years = [2021, 2022, 2023, 2024];
      const regions = ['North', 'South', 'East'];
      const table = regions.map((rName) => ({
        region: rName,
        values: years.map(() => rng.int(20, 95) * 10),
      }));
      const totals = years.map((_, i) => table.reduce((s, r) => s + r.values[i], 0));

      const tableHtml =
        `<table><thead><tr><th>Region</th>${years.map((y) => `<th>${y}</th>`).join('')}</tr></thead><tbody>`
        + table.map((r) => `<tr><td>${r.region}</td>${r.values.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')
        + `</tbody></table>`;
      const stimulus = `<p><strong>Units sold by region, 2021&ndash;2024</strong></p>${tableHtml}`;

      // Question 1: percent change for one region across two years.
      const ri = rng.int(0, regions.length - 1);
      const yi = rng.int(0, years.length - 2);
      const v0 = table[ri].values[yi], v1 = table[ri].values[yi + 1];
      // Equal consecutive values give a 0% change, which makes every distractor
      // collapse onto the key. Regenerate rather than ship a one-choice item.
      if (v0 === v1) return this.gen(rng, difficulty, seed);
      const change = ((v1 - v0) / v0) * 100;

      const q1 = mcSingle({
        templateId: `${this.id}.q1`, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `${stimulus}<p>From ${years[yi]} to ${years[yi + 1]}, units sold in the ${table[ri].region} region changed by approximately what percent?</p>`,
        correctValue: round(change, 1),
        distractors: [
          round(-change, 1),
          round(((v1 - v0) / v1) * 100, 1),  // wrong base
          round(v1 - v0, 1),                  // absolute change
          round(change / 2, 1),
        ].filter((v, i, arr) => arr.indexOf(v) === i && Math.abs(v - round(change, 1)) > 1e-9).slice(0, 4),
        format: (v) => `${v > 0 ? '' : ''}${v}%`,
        explanation: `The ${table[ri].region} region went from ${v0} to ${v1}, a change of ${v1 - v0}. Percent change divides by the <em>original</em> value: ${v1 - v0} / ${v0} = ${round(change, 1)}%. Dividing by the new value ${v1} is the trap.`,
      });

      // Question 2: which year had the greatest total. Numeric entry on the total.
      const maxIdx = totals.indexOf(Math.max(...totals));
      const q2 = numericEntry({
        templateId: `${this.id}.q2`, seed: seed + 1, difficulty, contentArea: this.contentArea, rng,
        stem: `${stimulus}<p>What was the total number of units sold across all three regions in the year with the greatest combined sales?</p>`,
        value: totals[maxIdx],
        explanation: `Column totals are ${years.map((y, i) => `${y}: ${totals[i]}`).join(', ')}. The greatest is ${years[maxIdx]} with ${totals[maxIdx]}. Reading across a row instead of down a column is the error to avoid.`,
      });

      return [q1, q2];
    },
  },
];
