/**
 * Brute-force verifier. Every template is instantiated across many seeds and
 * every generated item is validated. A template that produces a wrong key, a
 * duplicate choice, a non-finite answer or an unprovable "D" fails here rather
 * than in a mock test.
 *
 * Usage: node verify-templates.mjs [--per-template 300] [--sections 60]
 */
import { TEMPLATES } from './registry.mjs';
import { makeRng } from './rng.mjs';
import { validateItem, recheckQc } from './validate.mjs';
import { generateQuantSection } from './section.mjs';

const argv = process.argv.slice(2);
const argOf = (f, d) => { const i = argv.indexOf(f); return i === -1 ? d : Number(argv[i + 1]); };
const PER = argOf('--per-template', 300);
const SECTIONS = argOf('--sections', 60);
const DIFFICULTIES = ['easy', 'medium', 'hard'];

let generated = 0;
const failures = [];
const typeCounts = {};
const answerSpread = {};

console.log(`Verifying ${TEMPLATES.length} templates x ${PER} instances each\n`);

for (const t of TEMPLATES) {
  let ok = 0;
  const tFailures = [];
  for (let i = 0; i < PER; i++) {
    const seed = i + 1;
    const rng = makeRng(`${t.id}:${seed}`);
    const difficulty = DIFFICULTIES[i % 3];
    let produced;
    try {
      produced = t.gen(rng, difficulty, seed);
    } catch (err) {
      tFailures.push(`seed ${seed}: threw ${err.message}`);
      continue;
    }
    for (const item of (Array.isArray(produced) ? produced : [produced])) {
      generated++;
      typeCounts[item.type] = (typeCounts[item.type] ?? 0) + 1;
      const key = Array.isArray(item.answer?.correct) ? item.answer.correct.join('') : (item.answer?.correct ?? 'NE');
      answerSpread[item.type] ??= {};
      answerSpread[item.type][key] = (answerSpread[item.type][key] ?? 0) + 1;

      const errs = [...validateItem(item), ...recheckQc(item)];
      if (errs.length) tFailures.push(...errs.slice(0, 2));
      else ok++;
    }
  }
  const status = tFailures.length ? 'FAIL' : ' ok ';
  console.log(`[${status}] ${t.id.padEnd(32)} ${ok} valid${tFailures.length ? `, ${tFailures.length} problems` : ''}`);
  if (tFailures.length) failures.push({ template: t.id, problems: [...new Set(tFailures)].slice(0, 4) });
}

console.log(`\nAssembling ${SECTIONS} full sections...`);
let sectionsOk = 0;
for (let i = 0; i < SECTIONS; i++) {
  const tier = ['easy', 'medium', 'hard'][i % 3];
  const sectionNumber = (i % 2) + 1;
  try {
    const s = generateQuantSection({ seed: `verify-${i}`, sectionNumber, tier });
    const expected = sectionNumber === 1 ? 12 : 15;
    if (s.questions.length !== expected) {
      failures.push({ template: 'section-assembler', problems: [`seed verify-${i}: got ${s.questions.length} questions, expected ${expected}`] });
    } else sectionsOk++;
  } catch (err) {
    failures.push({ template: 'section-assembler', problems: [`seed verify-${i} (${tier}, section ${sectionNumber}): ${err.message}`] });
  }
}

console.log(`\n--- summary ---`);
console.log(`items generated : ${generated}`);
console.log(`sections built  : ${sectionsOk}/${SECTIONS}`);
console.log(`by type         : ${JSON.stringify(typeCounts)}`);
console.log(`\nAnswer-key spread (a heavy skew means distractors are predictable):`);
for (const [type, keys] of Object.entries(answerSpread)) {
  if (type === 'numeric_entry') continue;
  const total = Object.values(keys).reduce((a, b) => a + b, 0);
  const pcts = Object.entries(keys).sort().map(([k, n]) => `${k}:${Math.round((n / total) * 100)}%`).join(' ');
  console.log(`  ${type.padEnd(26)} ${pcts}`);
}

if (failures.length) {
  console.log(`\n${failures.length} FAILING COMPONENT(S):`);
  for (const f of failures.slice(0, 20)) {
    console.log(`\n  ${f.template}`);
    for (const p of f.problems) console.log(`    - ${p}`);
  }
  process.exit(1);
}
console.log('\nAll templates and sections passed.');
