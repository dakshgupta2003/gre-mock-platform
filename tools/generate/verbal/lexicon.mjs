/**
 * Loader and query helpers over the built lexicon.
 *
 * The two questions that matter for item safety:
 *   sharesSynset(a, b) - would these two words form a second valid answer pair?
 *   posOf(word)        - is this word even the right part of speech for the slot?
 */
import { greaPos } from './gre-wordlist.mjs';

/**
 * The lexicon is injected rather than read from disk, so these generators run
 * unchanged in the browser as well as in Node. The app imports
 * content/generated/lexicon.json and calls setLexicon once at startup; the CLI
 * scripts call loadLexiconFromDisk.
 */
let cache = null;

export function setLexicon(obj) {
  cache = obj;
  return cache;
}

export function loadLexicon() {
  if (!cache) {
    throw new Error(
      'lexicon not loaded: call setLexicon(json) in the browser, '
      + 'or loadLexiconFromDisk() in Node, before generating verbal items',
    );
  }
  return cache;
}

/** Node-only convenience for the CLI scripts and verifiers. */
export async function loadLexiconFromDisk(p) {
  if (cache) return cache;
  const [{ readFileSync }, pathMod, { fileURLToPath }] = await Promise.all([
    import('node:fs'), import('node:path'), import('node:url'),
  ]);
  const here = pathMod.dirname(fileURLToPath(import.meta.url));
  const file = p ?? pathMod.resolve(here, '../../../content/generated/lexicon.json');
  return setLexicon(JSON.parse(readFileSync(file, 'utf8')));
}

/** Every synset either word belongs to, across the whole in-scope graph. */
export function synsetsOf(word, lex = loadLexicon()) {
  return new Set([...(lex.words[word] ?? []), ...(lex.memberSynsets[word] ?? [])]);
}

/**
 * True when two words share any synset, i.e. WordNet considers them synonymous
 * in at least one sense. Two distractors that share a synset would form a
 * second correct pair, which makes the item unanswerable.
 */
export function sharesSynset(a, b, lex = loadLexicon()) {
  if (a === b) return true;
  const sa = synsetsOf(a, lex);
  for (const s of synsetsOf(b, lex)) if (sa.has(s)) return true;
  return false;
}

/** Parts of speech recorded for a word: n, v, a, s (satellite adj), r (adverb). */
export function posOf(word, lex = loadLexicon()) {
  const out = new Set();
  for (const sid of synsetsOf(word, lex)) {
    const s = lex.synsets[sid];
    if (s?.pos) out.add(s.pos);
  }
  return out;
}

const SLOT_POS = {
  'adj-prose': ['a', 's'], 'adj-person': ['a', 's'], 'adj-thing': ['a', 's'],
  'adj-argument': ['a', 's'], 'adj-action': ['a', 's'], 'adj-time': ['a', 's'],
  'verb-obj-person': ['v'], 'verb-obj-thing': ['v'], 'verb-obj-claim': ['v'],
  'noun-quantity': ['n'], 'noun-state': ['n'],
};

/**
 * Whether a word may fill a slot's blank.
 *
 * The curated tag in gre-wordlist.mjs wins over WordNet here. WordNet lists a
 * noun sense for "adamant" and "precipitate" that no GRE sentence would use,
 * and trusting it put adjectives into noun blanks.
 */
export function posMatchesSlot(word, slot, lex = loadLexicon()) {
  const want = SLOT_POS[slot] ?? [];
  const curated = greaPos(word);
  const wantFamily = new Set(want.map((p) => (p === 's' ? 'a' : p)));
  return wantFamily.has(curated);
}

export function definitionOf(synsetId, lex = loadLexicon()) {
  return lex.synsets[synsetId]?.def ?? '';
}
