/**
 * CLI: generate a Quantitative Reasoning section and write it to
 * content/generated/.
 *
 * Usage:
 *   node generate-quant-section.mjs --seed mytest-001 --section 1 --tier medium
 *   node generate-quant-section.mjs --seed mytest-001 --both
 */
import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { generateQuantSection } from './section.mjs';

const argv = process.argv.slice(2);
const argOf = (f, d) => { const i = argv.indexOf(f); return i === -1 ? d : argv[i + 1]; };
const seed = argOf('--seed', `test-${Date.now()}`);
const tier = argOf('--tier', 'medium');
const outDir = argOf('--out', path.resolve('../../content/generated'));

const sections = argv.includes('--both')
  ? [1, 2]
  : [Number(argOf('--section', 1))];

await mkdir(outDir, { recursive: true });

for (const n of sections) {
  const section = generateQuantSection({ seed, sectionNumber: n, tier });
  const file = path.join(outDir, `${seed}-quant-${n}.json`);
  await writeFile(file, JSON.stringify(section, null, 2) + '\n', 'utf8');

  const keys = section.questions
    .filter((q) => q.type === 'quantitative_comparison')
    .map((q) => q.answer.correct);
  console.log(
    `quant section ${n} (${tier}): ${section.questionCount} questions, ${section.timeMinutes} min\n` +
    `  mix: ${JSON.stringify(section.mix)}\n` +
    `  QC keys: ${keys.join(' ') || 'none'}\n` +
    `  -> ${file}`,
  );
}
