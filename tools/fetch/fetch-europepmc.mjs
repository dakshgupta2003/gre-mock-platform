/**
 * Pull CC BY / CC0 open-access article prose from Europe PMC as Reading
 * Comprehension passage candidates.
 *
 * Licence safety: the search query itself restricts results to CC BY and CC0.
 * Every record carries the licence string Europe PMC reported for that article,
 * so nothing enters the bank without provenance.
 *
 * Usage:  node fetch-europepmc.mjs [--per-topic 8] [--out <dir>]
 */
import path from 'node:path';
import { get, throttled, stripTags, isPassageShaped, isArgumentative, isAccessibleProse, sectionParagraphs, countWords, writeJsonl, writeManifest, die } from './lib.mjs';

const REST = 'https://www.ebi.ac.uk/europepmc/webservices/rest';
const LICENCE_FILTER = '(LICENSE:"cc by" OR LICENSE:"cc0") AND OPEN_ACCESS:y AND IN_EPMC:y AND HAS_FT:y';

// Subject spread chosen to match GRE passage topics, which lean to natural
// science, social science and history of science rather than clinical medicine.
const TOPICS = [
  { key: 'evolution',    q: 'TITLE:"evolution" OR TITLE:"natural selection"' },
  { key: 'ecology',      q: 'TITLE:"ecosystem" OR TITLE:"biodiversity"' },
  { key: 'neuroscience', q: 'TITLE:"memory" OR TITLE:"cognition"' },
  { key: 'climate',      q: 'TITLE:"climate" OR TITLE:"palaeoclimate"' },
  { key: 'archaeology',  q: 'TITLE:"archaeolog*" OR TITLE:"prehistoric"' },
  { key: 'sociology',    q: 'TITLE:"social inequality" OR TITLE:"migration"' },
  { key: 'linguistics',  q: 'TITLE:"language change" OR TITLE:"phonolog*"' },
  { key: 'genetics',     q: 'TITLE:"gene regulation" OR TITLE:"genome evolution"' },
];

const argv = process.argv.slice(2);
const argOf = (flag, dflt) => { const i = argv.indexOf(flag); return i === -1 ? dflt : argv[i + 1]; };
const PER_TOPIC = Number(argOf('--per-topic', 8));
const OUT_DIR = argOf('--out', path.resolve('../../content/raw/europepmc'));

async function searchTopic(topic) {
  const url = `${REST}/search?query=${encodeURIComponent(`(${topic.q}) AND ${LICENCE_FILTER}`)}`
            + `&format=json&pageSize=${PER_TOPIC}&resultType=core`;
  const data = await get(url, { json: true });
  return (data?.resultList?.result ?? [])
    .filter((r) => r.pmcid)
    .map((r) => ({
      topic: topic.key,
      pmcid: r.pmcid,
      doi: r.doi ?? null,
      title: stripTags(r.title ?? ''),
      journal: r.journalInfo?.journal?.title ?? null,
      year: r.pubYear ?? null,
      authors: r.authorString ?? null,
      license: r.license ?? 'unknown',
    }));
}

async function passagesFrom(meta) {
  const xml = await get(`${REST}/${meta.pmcid}/fullTextXML`, { text: true });

  // Prefer the sections that argue a case. Results sections narrate what was
  // done ("We then analyzed..."), which does not read like a GRE passage.
  // Plain-language summary sections (eLife digest, PLOS author summary,
  // PNAS significance) are written for a general educated reader. That is
  // exactly the GRE science-passage register, so they come first.
  const candidates = [
    ...sectionParagraphs(xml, /digest|author summary|significance|plain language/i),
    ...sectionParagraphs(xml, /intro|background/i),
    ...sectionParagraphs(xml, /discussion|conclusion|implication/i),
  ].filter(isPassageShaped).filter(isArgumentative).filter(isAccessibleProse);

  if (!candidates.length) return [];
  // One passage per article keeps the bank topically diverse.
  const chosen = candidates.sort(
    (a, b) => Math.abs(countWords(a) - 260) - Math.abs(countWords(b) - 260),
  )[0];

  return [{
    id: `epmc-${meta.pmcid}`,
    type: 'reading',
    measure: 'verbal',
    topic: meta.topic,
    text: chosen,
    wordCount: countWords(chosen),
    questionsWritten: false,
    source: {
      name: 'Europe PMC',
      articleTitle: meta.title,
      journal: meta.journal,
      year: meta.year,
      authors: meta.authors,
      doi: meta.doi,
      url: `https://europepmc.org/article/PMC/${meta.pmcid}`,
      license: meta.license,
      attribution: `${meta.authors ?? 'Authors'} (${meta.year ?? 'n.d.'}). ${meta.title} ${meta.journal ?? ''}. Licensed ${meta.license}.`,
      retrievedAt: new Date().toISOString(),
    },
  }];
}

(async () => {
  console.log(`Europe PMC: ${TOPICS.length} topics x ${PER_TOPIC} articles`);
  const metas = (await throttled(TOPICS, async (t) => {
    const hits = await searchTopic(t);
    console.log(`  ${t.key.padEnd(13)} ${hits.length} articles`);
    return hits;
  }, 700)).flat();

  console.log(`\nFetching full text for ${metas.length} articles...`);
  let done = 0;
  const passages = (await throttled(metas, async (m) => {
    const p = await passagesFrom(m).catch((e) => { console.warn(`  skip ${m.pmcid}: ${e.message}`); return []; });
    if (++done % 10 === 0) console.log(`  ${done}/${metas.length}`);
    return p;
  }, 900)).flat();

  const out = path.join(OUT_DIR, 'passages.jsonl');
  await writeJsonl(out, passages);
  await writeManifest(OUT_DIR, {
    source: 'europepmc',
    fetchedAt: new Date().toISOString(),
    licenseFilter: LICENCE_FILTER,
    articlesSearched: metas.length,
    passagesKept: passages.length,
    licenses: [...new Set(passages.map((p) => p.source.license))],
    note: 'All records are CC BY or CC0 per the search filter. Questions must still be written per passage.',
  });
  console.log(`\nWrote ${passages.length} passages to ${out}`);
})().catch(die);
