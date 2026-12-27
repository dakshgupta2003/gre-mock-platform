/**
 * Download Open English WordNet (CC BY 4.0) - the lexical base for generating
 * Sentence Equivalence and Text Completion items.
 *
 * Sentence Equivalence needs two words that make the sentence mean the same
 * thing, which is a synset relation rather than a loose synonym list. WordNet
 * is the only free resource that encodes that properly.
 *
 * Usage:  node fetch-wordnet.mjs [--out <dir>]
 */
import path from 'node:path';
import { createWriteStream } from 'node:fs';
import { mkdir, stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { get, writeManifest, die } from './lib.mjs';

const RELEASE = 'https://en-word.net/static/english-wordnet-2024.xml.gz';
const argv = process.argv.slice(2);
const argOf = (f, d) => { const i = argv.indexOf(f); return i === -1 ? d : argv[i + 1]; };
const OUT_DIR = argOf('--out', path.resolve('../../content/raw/wordnet'));

(async () => {
  await mkdir(OUT_DIR, { recursive: true });
  const dest = path.join(OUT_DIR, 'english-wordnet-2024.xml.gz');
  console.log(`Downloading Open English WordNet -> ${dest}`);

  const res = await get(RELEASE);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
  const { size } = await stat(dest);
  console.log(`Done: ${(size / 1024 / 1024).toFixed(1)} MB`);

  await writeManifest(OUT_DIR, {
    source: 'oewn',
    name: 'Open English WordNet 2024',
    fetchedAt: new Date().toISOString(),
    url: RELEASE,
    bytes: size,
    license: 'CC BY 4.0',
    attribution: 'Open English WordNet, by the Open English WordNet community, licensed CC BY 4.0. Derived from Princeton WordNet.',
    note: 'Attribution is required wherever generated vocabulary items are shown or shipped.',
  });
})().catch(die);
