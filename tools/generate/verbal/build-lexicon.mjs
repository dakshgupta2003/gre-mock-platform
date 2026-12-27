/**
 * Parse Open English WordNet (WN-LMF 1.3) into a compact lexical index.
 *
 * The full release is ~98 MB of XML. We keep only what the verbal generators
 * need: for each word in the curated GRE-level list, its synsets; and for each
 * of those synsets, its members, part of speech and definition.
 *
 * The synset members matter as much as the headwords: a Sentence Equivalence
 * item is correct only if its two keys share a synset, and its distractors are
 * safe only if they share no synset with the keys or with each other. Both
 * checks need the membership graph, so it is kept whole for the synsets in
 * scope.
 *
 * Licence: Open English WordNet is CC BY 4.0. The attribution travels in the
 * output file and must be shown wherever generated items appear.
 *
 * Usage: node build-lexicon.mjs [--in <path.xml.gz>] [--out <path.json>]
 */
import path from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { mkdir } from 'node:fs/promises';
import { GRE_WORDS } from './gre-wordlist.mjs';

const argv = process.argv.slice(2);
const argOf = (f, d) => { const i = argv.indexOf(f); return i === -1 ? d : argv[i + 1]; };
const IN = argOf('--in', path.resolve('../../../content/raw/wordnet/english-wordnet-2024.xml.gz'));
const OUT = argOf('--out', path.resolve('../../../content/generated/lexicon.json'));

const decode = (s) => s
  .replace(/&apos;/g, "'").replace(/&quot;/g, '"')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

console.log(`Reading ${IN}`);
const xml = gunzipSync(readFileSync(IN)).toString('utf8');
console.log(`  ${(xml.length / 1048576).toFixed(1)} MB of XML`);

// ---- pass 1: lexical entries -> lemma, pos, synset ids ----
const lemmaToSenses = new Map();   // lemma -> [{synset, pos}]
const synsetMembers = new Map();   // synsetId -> Set(lemma)

const entryRe = /<LexicalEntry\b[^>]*>([\s\S]*?)<\/LexicalEntry>/g;
const lemmaRe = /<Lemma\s+writtenForm="([^"]*)"\s+partOfSpeech="([^"]*)"/;
const senseRe = /<Sense\b[^>]*\bsynset="([^"]+)"/g;

let entries = 0;
for (const m of xml.matchAll(entryRe)) {
  entries++;
  const body = m[1];
  const lm = lemmaRe.exec(body);
  if (!lm) continue;
  const lemma = decode(lm[1]);
  const pos = lm[2];
  // Single words only. Multi-word expressions do not work as answer choices.
  if (/[\s_'.\-0-9]/.test(lemma)) continue;
  if (lemma !== lemma.toLowerCase()) continue;   // drops proper nouns

  for (const s of body.matchAll(senseRe)) {
    const synset = s[1];
    if (!lemmaToSenses.has(lemma)) lemmaToSenses.set(lemma, []);
    lemmaToSenses.get(lemma).push({ synset, pos });
    if (!synsetMembers.has(synset)) synsetMembers.set(synset, new Set());
    synsetMembers.get(synset).add(lemma);
  }
}
console.log(`  ${entries} lexical entries, ${lemmaToSenses.size} single-word lemmas`);

// ---- pass 2: synset definitions ----
const synsetRe = /<Synset\b([^>]*)>([\s\S]*?)<\/Synset>/g;
const defRe = /<Definition>([\s\S]*?)<\/Definition>/;
const exRe = /<Example[^>]*>([\s\S]*?)<\/Example>/g;
const attr = (s, name) => (new RegExp(`${name}="([^"]*)"`).exec(s) ?? [])[1];

const synsetInfo = new Map();
for (const m of xml.matchAll(synsetRe)) {
  const id = attr(m[1], 'id');
  if (!id) continue;
  const d = defRe.exec(m[2]);
  synsetInfo.set(id, {
    pos: attr(m[1], 'partOfSpeech') ?? '',
    def: d ? decode(d[1]).replace(/\s+/g, ' ').trim() : '',
    examples: [...m[2].matchAll(exRe)].map((e) => decode(e[1]).replace(/\s+/g, ' ').trim()).slice(0, 2),
  });
}
console.log(`  ${synsetInfo.size} synsets`);

// ---- scope: curated GRE words, plus every synset they belong to ----
const wanted = new Set(GRE_WORDS.map((w) => w.toLowerCase()));
const inScopeSynsets = new Set();
for (const w of wanted) {
  for (const s of lemmaToSenses.get(w) ?? []) inScopeSynsets.add(s.synset);
}

const words = {};
for (const w of wanted) {
  const senses = lemmaToSenses.get(w);
  if (!senses) continue;
  words[w] = senses.map((s) => s.synset);
}

const synsets = {};
for (const id of inScopeSynsets) {
  const info = synsetInfo.get(id);
  if (!info) continue;
  synsets[id] = {
    pos: info.pos,
    def: info.def,
    members: [...(synsetMembers.get(id) ?? [])].sort(),
    examples: info.examples,
  };
}

// Reverse index: every lemma appearing in any in-scope synset, mapped to those
// synsets. Needed to prove a distractor shares no synset with a key.
const memberSynsets = {};
for (const [id, s] of Object.entries(synsets)) {
  for (const m of s.members) (memberSynsets[m] ??= []).push(id);
}

const missing = [...wanted].filter((w) => !words[w]).sort();
const out = {
  source: 'Open English WordNet 2024',
  license: 'CC BY 4.0',
  attribution: 'Open English WordNet, by the Open English WordNet community, licensed CC BY 4.0. Derived from Princeton WordNet.',
  builtAt: new Date().toISOString(),
  counts: {
    curatedWords: wanted.size,
    curatedWordsFound: Object.keys(words).length,
    synsetsInScope: Object.keys(synsets).length,
    lemmasReachable: Object.keys(memberSynsets).length,
  },
  wordsNotInWordNet: missing,
  words,
  synsets,
  memberSynsets,
};

await mkdir(path.dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(out), 'utf8');
console.log(`\ncurated words found : ${out.counts.curatedWordsFound}/${wanted.size}`);
if (missing.length) console.log(`not in WordNet      : ${missing.join(', ')}`);
console.log(`synsets in scope    : ${out.counts.synsetsInScope}`);
console.log(`reachable lemmas    : ${out.counts.lemmasReachable}`);
console.log(`-> ${OUT}`);
