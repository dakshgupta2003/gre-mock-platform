/**
 * Geometry templates.
 *
 * Each item carries an SVG figure built by ../figures.mjs from the same values
 * that render its stem, so the diagram cannot disagree with the question. The
 * figures follow ETS's convention: drawn to scale for lines and angles, except
 * where that is impossible (a solid in perspective), which is marked.
 *
 * One template has no figure on purpose. geo.qc-triangle-inequality asks about a
 * third side that the given information does not fix; any drawing of it would
 * show one particular length and so contradict the answer, which is that the
 * relationship cannot be determined.
 */
import { qc, qcIndeterminate, mcSingle, numericEntry } from '../item.mjs';
import { round } from '../rng.mjs';
import {
  circleFigure, coordinatePlane, cylinderFigure, rectangleFigure,
  regularPolygon, rightTriangle, similarTriangles, squareFigure,
} from '../figures.mjs';

const num = (x) => `${round(x, 3)}`;
const PYTH = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 12, 15], [6, 8, 10], [20, 21, 29]];

export const geometryTemplates = [
  {
    id: 'geo.pythagorean',
    contentArea: 'geometry.triangles',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      const [a, b, c] = rng.pick(PYTH);
      const k = rng.pick([1, 1, 1, 2, 3]);
      const findHyp = rng() < 0.6;
      const value = findHyp ? c * k : b * k;
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: findHyp
          ? `A right triangle has legs of length ${a * k} and ${b * k}. What is the length of the hypotenuse?`
          : `A right triangle has a hypotenuse of length ${c * k} and one leg of length ${a * k}. What is the length of the other leg?`,
        figure: rightTriangle({
          legA: a * k, legB: b * k, hyp: c * k,
          unknown: findHyp ? 'hyp' : 'legB',
        }),
        value,
        explanation: findHyp
          ? `By the Pythagorean theorem, ${a * k}<sup>2</sup> + ${b * k}<sup>2</sup> = ${(a * k) ** 2} + ${(b * k) ** 2} = ${(c * k) ** 2}, so the hypotenuse is ${value}. This is the ${a}-${b}-${c} triple${k > 1 ? ` scaled by ${k}` : ''}.`
          : `Rearranging, leg<sup>2</sup> = ${c * k}<sup>2</sup> &minus; ${a * k}<sup>2</sup> = ${(c * k) ** 2} &minus; ${(a * k) ** 2} = ${(b * k) ** 2}, so the other leg is ${value}. Adding instead of subtracting is the error here, since the hypotenuse is the largest side.`,
      });
    },
  },

  {
    id: 'geo.circle-area-circumference',
    contentArea: 'geometry.circles',
    difficulty: 'easy',
    gen(rng, difficulty, seed) {
      const r = rng.int(2, 14);
      const wantArea = rng() < 0.5;
      const value = wantArea ? Math.PI * r * r : 2 * Math.PI * r;
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `A circle has radius ${r}. What is its ${wantArea ? 'area' : 'circumference'}?`,
        figure: circleFigure({ radius: r }),
        correctValue: wantArea ? r * r : 2 * r,
        distractors: [
          wantArea ? 2 * r : r * r,       // swapped formula
          wantArea ? r * r * 2 : r,       // half/double slip
          wantArea ? 4 * r : 4 * r * r,
          wantArea ? r : r * r * r,
        ].filter((v, i, arr) => arr.indexOf(v) === i && v !== (wantArea ? r * r : 2 * r)).slice(0, 4),
        format: (v) => `${v}&pi;`,
        explanation: `Area is &pi;<em>r</em><sup>2</sup> = ${r * r}&pi; and circumference is 2&pi;<em>r</em> = ${2 * r}&pi;. The question asks for the ${wantArea ? 'area' : 'circumference'}, so the answer is ${wantArea ? r * r : 2 * r}&pi; &asymp; ${round(value, 2)}. Mixing the two formulas is the distractor above.`,
      });
    },
  },

  {
    id: 'geo.rectangle-dimensions',
    contentArea: 'geometry.polygons',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const w = rng.int(3, 18), h = rng.int(3, 18);
      const askPerimeter = rng() < 0.5;
      const value = askPerimeter ? 2 * (w + h) : w * h;
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `A rectangle has width ${w} and height ${h}. What is its ${askPerimeter ? 'perimeter' : 'area'}?`,
        figure: rectangleFigure({ width: w, height: h }),
        value,
        explanation: askPerimeter
          ? `Perimeter is 2(width + height) = 2(${w} + ${h}) = ${value}. Its area would be ${w * h}, a different quantity.`
          : `Area is width &times; height = ${w} &times; ${h} = ${value}. Its perimeter would be ${2 * (w + h)}.`,
      });
    },
  },

  {
    id: 'geo.polygon-angles',
    contentArea: 'geometry.polygons',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const n = rng.int(5, 12);
      const askInterior = rng() < 0.5;
      const sum = (n - 2) * 180;
      const each = sum / n;
      const value = askInterior ? round(each, 4) : round(360 / n, 4);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `What is the measure, in degrees, of each ${askInterior ? 'interior' : 'exterior'} angle of a regular polygon with ${n} sides?`,
        figure: regularPolygon({ n }),
        correctValue: value,
        distractors: [
          askInterior ? round(360 / n, 4) : round(each, 4),
          round(sum, 4),
          round(180 / n, 4),
          round(sum / (n - 2), 4),
        ].filter((v, i, arr) => arr.indexOf(v) === i && Math.abs(v - value) > 1e-9).slice(0, 4),
        format: (v) => `${v}&deg;`,
        explanation: `The interior angles of an <em>n</em>-sided polygon sum to (<em>n</em> &minus; 2) &times; 180&deg; = ${sum}&deg;, so each interior angle of a regular ${n}-gon is ${round(each, 4)}&deg;. Exterior angles always sum to 360&deg;, so each is 360/${n} = ${round(360 / n, 4)}&deg;. The answer here is ${value}&deg;.`,
      });
    },
  },

  {
    id: 'geo.coordinate-distance',
    contentArea: 'geometry.coordinate-geometry',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const [a, b, c] = rng.pick(PYTH);
      const x1 = rng.int(-6, 6), y1 = rng.int(-6, 6);
      const x2 = x1 + a * rng.sign(), y2 = y1 + b * rng.sign();
      return numericEntry({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `In the <em>xy</em>-plane, what is the distance between the points (${x1}, ${y1}) and (${x2}, ${y2})?`,
        figure: coordinatePlane({ points: [[x1, y1], [x2, y2]] }),
        value: c,
        explanation: `The distance formula gives &radic;((${x2} &minus; ${x1})<sup>2</sup> + (${y2} &minus; ${y1})<sup>2</sup>) = &radic;(${a ** 2} + ${b ** 2}) = &radic;${c ** 2} = ${c}. The horizontal and vertical gaps are ${a} and ${b}, the legs of a ${a}-${b}-${c} right triangle.`,
      });
    },
  },

  {
    id: 'geo.cylinder-volume',
    contentArea: 'geometry.solids',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      const r = rng.int(2, 9), h = rng.int(2, 15);
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `A right circular cylinder has radius ${r} and height ${h}. What is its volume?`,
        figure: cylinderFigure({ radius: r, height: h }),
        correctValue: r * r * h,
        distractors: [
          2 * r * h,          // used circumference
          r * h,              // forgot to square
          r * r,              // forgot height
          2 * r * r * h,      // doubled
        ].filter((v, i, arr) => arr.indexOf(v) === i && v !== r * r * h).slice(0, 4),
        format: (v) => `${v}&pi;`,
        explanation: `Volume of a cylinder is &pi;<em>r</em><sup>2</sup><em>h</em> = &pi; &times; ${r}<sup>2</sup> &times; ${h} = ${r * r * h}&pi;. Forgetting to square the radius gives ${r * h}&pi;, which is a listed distractor.`,
      });
    },
  },

  {
    id: 'geo.similar-triangles',
    contentArea: 'geometry.triangles',
    difficulty: 'hard',
    gen(rng, difficulty, seed) {
      const k = rng.pick([2, 3, 4, 5]);
      const side = rng.int(3, 12);
      const areaSmall = rng.int(4, 30);
      const areaBig = areaSmall * k * k;
      return mcSingle({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `Two similar triangles have corresponding sides in the ratio 1 : ${k}. The area of the smaller triangle is ${areaSmall}. What is the area of the larger triangle?`,
        figure: similarTriangles({ k }),
        correctValue: areaBig,
        distractors: [
          areaSmall * k,          // scaled linearly - the main trap
          areaSmall * k * k * k,  // cubed, as for volume
          areaSmall + k,
          round(areaSmall / k, 3),
        ].filter((v, i, arr) => arr.indexOf(v) === i && v !== areaBig).slice(0, 4),
        format: num,
        explanation: `Areas of similar figures scale as the <em>square</em> of the linear ratio. With sides in ratio 1 : ${k}, areas are in ratio 1 : ${k * k}, so the larger area is ${areaSmall} &times; ${k * k} = ${areaBig}. Multiplying by ${k} instead of ${k * k} is the standard error; cubing applies to volumes, not areas.`,
      });
    },
  },

  {
    id: 'geo.qc-triangle-inequality',
    alwaysD: true,
    contentArea: 'geometry.triangles',
    difficulty: 'hard',
    gen(rng, difficulty, seed) {
      // Two sides fix only a range for the third, so comparing it with a value
      // inside that range is indeterminate.
      const p = rng.int(5, 12), q = rng.int(5, 12);
      const lo = Math.abs(p - q), hi = p + q;
      const mid = Math.floor((lo + hi) / 2);
      return qcIndeterminate({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `Two sides of a triangle have lengths ${p} and ${q}.`,
        quantityA: 'The length of the third side',
        quantityB: `${mid}`,
        witnesses: [
          { a: lo + 0.5, b: mid },
          { a: hi - 0.5, b: mid },
        ],
        explanation: `The triangle inequality bounds the third side strictly between ${lo} and ${hi}, but does not fix it. It could be ${lo + 0.5}, which is less than ${mid}, or ${hi - 0.5}, which is greater. Both are valid triangles, so the relationship cannot be determined.`,
      });
    },
  },

  {
    id: 'geo.qc-area-vs-perimeter',
    contentArea: 'geometry.polygons',
    difficulty: 'medium',
    gen(rng, difficulty, seed) {
      // Side 4 is the one case where area and perimeter coincide; include it
      // deliberately so that C is a live answer.
      const s = rng() < 0.2 ? 4 : rng.int(2, 12);
      // Area beats perimeter for every side above 4, so fixing the order of the
      // quantities would make A the answer in most instances.
      const areaFirst = rng() < 0.5;
      return qc({
        templateId: this.id, seed, difficulty, contentArea: this.contentArea, rng,
        stem: `A square has side length ${s}.`,
        figure: squareFigure({ side: s }),
        quantityA: areaFirst ? 'The area of the square' : 'The perimeter of the square',
        quantityB: areaFirst ? 'The perimeter of the square' : 'The area of the square',
        a: areaFirst ? s * s : 4 * s,
        b: areaFirst ? 4 * s : s * s,
        explanation: `Area is ${s}<sup>2</sup> = ${s * s} and perimeter is 4 &times; ${s} = ${4 * s}. ${s * s === 4 * s ? 'They are equal, which happens only when the side is 4.' : `Since ${s * s} ${s * s > 4 * s ? '>' : '<'} ${4 * s}, the ${s * s > 4 * s ? 'area' : 'perimeter'} is greater, so Quantity ${(s * s > 4 * s) === areaFirst ? 'A' : 'B'} is greater.`} Comparing an area with a length is dimensionally odd but well defined once both are numbers.`,
      });
    },
  },
];
