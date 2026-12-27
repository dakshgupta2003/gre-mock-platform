/**
 * Pull public-domain humanities and social-science prose from Wikisource as
 * Reading Comprehension passage candidates.
 *
 * Licence note: Wikisource site text is CC BY-SA 4.0, but the works below are
 * transcriptions of public-domain originals, so the underlying prose is PD.
 * Each record records both facts so the share-alike question stays answerable.
 *
 * Usage:  node fetch-wikisource.mjs [--per-work 4] [--out <dir>]
 */
import path from 'node:path';
import { get, throttled, stripTags, isPassageShaped, isArgumentative, isAccessibleProse, countWords, writeJsonl, writeManifest, die } from './lib.mjs';

const API = 'https://en.wikisource.org/w/api.php';

// Public-domain works whose register matches GRE humanities / social-science
// passages: argued non-fiction by a single author, pre-1929 so PD in the US.
const WORKS = [
  { key: 'mill_liberty',      title: 'On Liberty',                                  topic: 'political philosophy' },
  { key: 'emerson_essays',    title: 'Essays: First Series',                        topic: 'philosophy' },
  { key: 'darwin_origin',     title: 'On the Origin of Species (1859)',             topic: 'history of science' },
  { key: 'huxley_lectures',   title: 'Science and Culture, and Other Essays',       topic: 'history of science' },
  { key: 'veblen_leisure',    title: 'The Theory of the Leisure Class',             topic: 'economics' },
  { key: 'dubois_souls',      title: 'The Souls of Black Folk',                     topic: 'social science' },
  { key: 'wollstonecraft',    title: 'A Vindication of the Rights of Woman',        topic: 'political philosophy' },
  { key: 'james_pragmatism',  title: 'Pragmatism: A New Name for Some Old Ways of Thinking', topic: 'philosophy' },
  { key: 'keynes_consequences', title: 'The Economic Consequences of the Peace',    topic: 'economics' },
  { key: 'russell_problems',  title: 'The Problems of Philosophy',                  topic: 'philosophy' },
];

const argv = process.argv.slice(2);
const argOf = (f, d) => { const i = argv.indexOf(f); return i === -1 ? d : argv[i + 1]; };
const PER_WORK = Number(argOf('--per-work', 4));
const OUT_DIR = argOf('--out', path.resolve('../../content/raw/wikisource'));

/** Subpages of a work are its chapters. prefixsearch also returns unrelated
 *  near-matches, so keep only true subpages of this work. */
async function subpages(title) {
  const url = `${API}?action=query&format=json&list=prefixsearch`
            + `&pssearch=${encodeURIComponent(title + '/')}&pslimit=40`;
  const data = await get(url, { json: true });
  return (data?.query?.prefixsearch ?? [])
    .map((p) => p.title)
    .filter((t) => t.startsWith(title + '/'))
    .filter((t) => !/front ?matter|table of contents|index|preface|appendix|notes$/i.test(t))
    .sort();
}

/**
 * Wikisource does not have the TextExtracts extension enabled, so
 * prop=extracts returns nothing. Render through action=parse instead and take
 * the paragraph elements.
 */
async function paragraphs(title) {
  const url = `${API}?action=parse&format=json&formatversion=2&prop=text`
            + `&page=${encodeURIComponent(title)}`;
  const data = await get(url, { json: true });
  const html = data?.parse?.text ?? '';
  return [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)]
    .map((m) => stripTags(m[1]))
    .filter((p) => p && !/^(=+|\[|Chapter\b|CHAPTER\b)/.test(p));
}

(async () => {
  console.log(`Wikisource: ${WORKS.length} public-domain works`);
  const records = [];

  await throttled(WORKS, async (work) => {
    let titles = await subpages(work.title);
    if (!titles.length) titles = [work.title];
    titles = titles.slice(0, Math.max(PER_WORK * 3, 6));

    const kept = [];
    for (const t of titles) {
      if (kept.length >= PER_WORK) break;
      const paras = await paragraphs(t).catch(() => []);
      if (!paras.length) continue;
      const good = paras
        .filter(isPassageShaped)
        .filter(isArgumentative)
        .filter(isAccessibleProse)
        .sort((a, b) => Math.abs(countWords(a) - 280) - Math.abs(countWords(b) - 280));
      if (!good.length) continue;
      const chosen = good[0];
      kept.push(chosen);
      records.push({
        id: `ws-${work.key}-${kept.length}`,
        type: 'reading',
        measure: 'verbal',
        topic: work.topic,
        text: chosen,
        wordCount: countWords(chosen),
        questionsWritten: false,
        source: {
          name: 'Wikisource',
          work: work.title,
          page: t,
          url: `https://en.wikisource.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`,
          license: 'public-domain-original; Wikisource transcription CC BY-SA 4.0',
          underlyingWorkStatus: 'public domain (US, pre-1929 publication)',
          attribution: `${work.title}, transcribed at Wikisource.`,
          retrievedAt: new Date().toISOString(),
        },
      });
    }
    console.log(`  ${work.key.padEnd(22)} ${kept.length} passages`);
  }, 2500);

  const out = path.join(OUT_DIR, 'passages.jsonl');
  await writeJsonl(out, records);
  await writeManifest(OUT_DIR, {
    source: 'wikisource',
    fetchedAt: new Date().toISOString(),
    worksPulled: WORKS.map((w) => w.title),
    passagesKept: records.length,
    note: 'Underlying works are public domain in the US. The Wikisource transcription layer is CC BY-SA 4.0; attribute Wikisource if the bank is ever published.',
  });
  console.log(`\nWrote ${records.length} passages to ${out}`);
})().catch(die);
