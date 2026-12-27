/**
 * Spread the answer keys of authored questions across the choice positions.
 *
 * Authoring a question means writing the correct answer first and the wrong
 * answers after it; that is how anyone drafts one. Left alone, the result is a
 * bank whose key is the first choice almost every time, which makes the test
 * worthless: answering "pick the first option" would score far above chance. A
 * verification pass on the authored RC bank found 79 of 81 single-answer keys
 * sitting on choice A.
 *
 * This script permutes each question's choices, relabels the ids A, B, C... by
 * their new position, and rewrites the answer accordingly. The order comes from
 * a hash of the question id, so it is stable across runs and reviewable in a
 * diff rather than different every time it is run.
 *
 * The hard part is prose. Explanations refer to choices by letter ("That is A.
 * B contradicts the passage"), so moving a choice without rewriting its letter
 * would make every explanation wrong — a worse defect than the one being fixed,
 * because a test taker reading the review would be misinformed rather than
 * merely lucky. Letter references are therefore remapped through a placeholder
 * pass, so that A->C and C->A cannot overwrite each other.
 *
 * That remapping treats every standalone A-E in an explanation as a choice
 * reference, which is a real assumption: a bare "A" used as the indefinite
 * article would be silently rewritten into a different letter. Telling the two
 * apart automatically does not work, because the distinguishing feature is
 * whether the next word is a verb ("A restates the definition") or a noun ("A
 * mechanism the passage rejects"), and no word list covers English.
 *
 * So the check is a review step rather than a predicate. Run
 *
 *   node tools/import/shuffle-choices.mjs --audit
 *
 * to print every standalone letter with its context, and read them. That audit
 * was run over this bank: of 455 tokens, exactly one was an article, in
 * rc-epmc715796-q2, and it was reworded. Run it again after authoring new
 * questions, before reordering them.
 *
 * Questions already marked are skipped, so running the script twice does not
 * reshuffle a bank that has been reviewed.
 *
 * Usage:
 *   node tools/import/shuffle-choices.mjs --dry-run
 *   node tools/import/shuffle-choices.mjs
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const BANKS = join(here, '..', '..', 'content', 'banks');
// v1 ranked the choices by a hash of each choice id. That looked random but was
// not: hashing strings that differ only in their last byte left the key on C in
// 52% of questions. v2 seeds a PRNG from the question id once and runs a proper
// Fisher-Yates shuffle, which is uniform over permutations. Anything still
// marked v1 is reshuffled.
const MARKER = 'shuffled-v2';
const LETTERS = 'ABCDEFGH';

/** A standalone capital A-E, which this script reads as a choice reference. */
const LETTER_TOKEN = /(?<![A-Za-z])([A-E])(?![A-Za-z])/g;

/** Deterministic 32-bit hash of a string, so an ordering is reproducible. */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: small seeded PRNG, enough for shuffling five choices. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Shuffle the choices uniformly, seeded from the question id so it is stable. */
function permute(question) {
  const next = rng(hash(question.id));
  const out = [...question.choices];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Remap letter references in prose, via placeholders so swaps do not collide. */
function remapLetters(text, map) {
  let out = String(text);
  for (const [from] of map) {
    out = out.replace(new RegExp(`(?<![A-Za-z])${from}(?![A-Za-z])`, 'g'), `\u0000${from}\u0000`);
  }
  for (const [from, to] of map) {
    out = out.split(`\u0000${from}\u0000`).join(to);
  }
  return out;
}

export function shuffleQuestion(question) {
  if (!question.choices?.length || question.choiceOrder === MARKER) return null;

  const ordered = permute(question);
  const map = new Map(); // old id -> new id
  const choices = ordered.map((c, i) => {
    map.set(c.id, LETTERS[i]);
    return { ...c, id: LETTERS[i] };
  });
  if (ordered.every((c, i) => c.id === question.choices[i].id)) {
    // Already in hash order; still mark it so the pass is recorded.
    return { ...question, choiceOrder: MARKER };
  }

  const answer = { ...question.answer };
  if (typeof answer.correct === 'string') answer.correct = map.get(answer.correct);
  else if (Array.isArray(answer.correct)) {
    answer.correct = answer.correct.map((id) => map.get(id)).sort();
  }

  return {
    ...question,
    choices,
    answer,
    explanationHtml: remapLetters(question.explanationHtml, map),
    choiceOrder: MARKER,
  };
}

/** Print every standalone letter in context, for a human to read. */
function audit() {
  let total = 0;
  for (const file of readdirSync(BANKS).filter((f) => f.endsWith('.jsonl'))) {
    for (const line of readFileSync(join(BANKS, file), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const q = JSON.parse(line);
      const text = q.explanationHtml ?? '';
      for (const m of text.matchAll(LETTER_TOKEN)) {
        total++;
        const from = Math.max(0, m.index - 30);
        console.log(`${q.id} :: ...${text.slice(from, m.index)}[${m[1]}]${text.slice(m.index + 1, m.index + 40)}...`);
      }
    }
  }
  console.log(`\n${total} standalone letter token(s). Each must be a choice reference, not an article.`);
}

function main(argv) {
  if (argv.includes('--audit')) return audit();
  const dry = argv.includes('--dry-run');
  let changed = 0;
  const blocked = [];
  const pending = [];

  // Every file is processed before anything is written, so one blocked question
  // cannot leave the bank half-reordered.
  for (const file of readdirSync(BANKS).filter((f) => f.endsWith('.jsonl'))) {
    const path = join(BANKS, file);
    const lines = readFileSync(path, 'utf8').split('\n');
    const out = lines.map((line) => {
      if (!line.trim()) return line;
      const q = JSON.parse(line);
      const next = shuffleQuestion(q);
      if (!next) return line;
      // A remap is a bijection over letters, so the count of letter tokens must
      // survive it. A change here means the rewrite damaged the prose.
      const before = (q.explanationHtml.match(LETTER_TOKEN) ?? []).length;
      const after = (next.explanationHtml.match(LETTER_TOKEN) ?? []).length;
      if (before !== after) {
        blocked.push(`${file} ${q.id}: letter tokens went from ${before} to ${after} during remap`);
        return line;
      }
      changed++;
      return JSON.stringify(next);
    });
    pending.push([path, out.join('\n')]);
  }

  if (!blocked.length && !dry) {
    for (const [path, text] of pending) writeFileSync(path, text, 'utf8');
  }

  if (blocked.length) {
    console.error(`${blocked.length} problem(s), nothing written:`);
    for (const b of blocked) console.error('  - ' + b);
    process.exit(1);
  }
  console.log(dry ? `${changed} question(s) would be reordered` : `${changed} question(s) reordered`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
