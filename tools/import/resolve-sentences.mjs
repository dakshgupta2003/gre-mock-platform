/**
 * Resolve select-in-passage answers from a quoted fragment to an index.
 *
 * Authoring a select-in-passage item by hand means stating which sentence is
 * correct. Typing a sentence index is the one part of that job a human reliably
 * gets wrong: the index depends on splitSentences(), which is not obvious by
 * eye, and an off-by-one silently marks the wrong sentence correct.
 *
 * So authors write a distinctive fragment of the intended sentence instead:
 *
 *   "answer": { "sentenceMatch": "go to sleep at their post" }
 *
 * This script finds the sentence containing that fragment and rewrites the
 * answer in place as:
 *
 *   "answer": { "sentenceIndex": 7, "sentenceText": "Both teachers and ..." }
 *
 * It refuses to guess. A fragment that matches no sentence, or more than one,
 * is an error and nothing is written. The importer then re-checks the index
 * against the stored text, so a later change to splitSentences() is caught
 * rather than silently shifting every answer.
 *
 * Usage:
 *   node tools/import/resolve-sentences.mjs                  # all bank files
 *   node tools/import/resolve-sentences.mjs rc-foo-001.jsonl # one file
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname } from 'node:path';
import { splitSentences } from './schema.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..', '..');
const BANKS = join(ROOT, 'content', 'banks');
const RAW = join(ROOT, 'content', 'raw');

/** Load every collected passage, keyed by id. */
function loadPassages() {
  const map = new Map();
  if (!existsSync(RAW)) return map;
  for (const source of readdirSync(RAW)) {
    const file = join(RAW, source, 'passages.jsonl');
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const p = JSON.parse(line);
      map.set(p.id, p);
    }
  }
  return map;
}

export function resolveFile(file, passages) {
  const lines = readFileSync(file, 'utf8').split('\n');
  const errors = [];
  let changed = 0;
  const out = lines.map((line) => {
    if (!line.trim()) return line;
    const q = JSON.parse(line);
    const match = q.answer?.sentenceMatch;
    if (q.type !== 'reading_comprehension' || q.subtype !== 'select_in_passage' || !match) return line;

    const passage = passages.get(q.passageId);
    if (!passage) {
      errors.push(`${q.id}: passage "${q.passageId}" not found, cannot resolve`);
      return line;
    }
    const sents = splitSentences(passage.text);
    const needle = String(match).replace(/\s+/g, ' ').trim();
    const hits = [];
    sents.forEach((s, i) => {
      if (s.replace(/\s+/g, ' ').includes(needle)) hits.push(i);
    });
    if (hits.length === 0) {
      errors.push(`${q.id}: fragment "${needle.slice(0, 50)}" matches no sentence in ${q.passageId}`);
      return line;
    }
    if (hits.length > 1) {
      errors.push(`${q.id}: fragment "${needle.slice(0, 50)}" matches sentences ${hits.join(', ')} — make it unique`);
      return line;
    }
    const idx = hits[0];
    q.answer = { sentenceIndex: idx, sentenceText: sents[idx] };
    changed++;
    return JSON.stringify(q);
  });

  if (errors.length) return { errors, changed: 0 };
  if (changed) writeFileSync(file, out.join('\n'), 'utf8');
  return { errors: [], changed };
}

function main(argv) {
  const passages = loadPassages();
  const targets = argv.length
    ? argv.map((a) => (a.includes('/') || a.includes('\\') ? a : join(BANKS, a)))
    : readdirSync(BANKS).filter((f) => f.endsWith('.jsonl')).map((f) => join(BANKS, f));

  let total = 0;
  const allErrors = [];
  for (const file of targets) {
    const { errors, changed } = resolveFile(file, passages);
    if (errors.length) allErrors.push(...errors);
    else if (changed) console.log(`${basename(file)}: resolved ${changed}`);
    total += changed;
  }
  if (allErrors.length) {
    console.error(`\n${allErrors.length} problem(s), nothing written:`);
    for (const e of allErrors) console.error('  - ' + e);
    process.exit(1);
  }
  console.log(`resolved ${total} select-in-passage answer(s)`);
}

// argv[1] is absent when this module is imported rather than run, so guard it
// rather than letting pathToFileURL throw on undefined.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
