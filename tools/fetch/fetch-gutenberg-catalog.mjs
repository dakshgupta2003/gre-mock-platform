/**
 * Download the Project Gutenberg catalog (public domain) and shortlist
 * English-language non-fiction suitable for GRE humanities passages.
 *
 * IMPORTANT: this script touches www.gutenberg.org exactly once, for the
 * catalog file that PG itself publishes for this purpose. PG's robot policy
 * blocks automated access to the site and directs bulk users to mirrors, so
 * book TEXT must be fetched from a mirror, slowly. The shortlist below emits
 * mirror URLs; it does not download any book.
 *
 * Usage:  node fetch-gutenberg-catalog.mjs [--limit 400] [--out <dir>]
 */
import path from 'node:path';
import { createWriteStream, createReadStream } from 'node:fs';
import { mkdir, stat, readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip } from 'node:zlib';
import { get, writeJsonl, writeManifest, die } from './lib.mjs';

const CATALOG = 'https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz';
const MIRROR = 'https://aleph.gutenberg.org';

const argv = process.argv.slice(2);
const argOf = (f, d) => { const i = argv.indexOf(f); return i === -1 ? d : argv[i + 1]; };
const LIMIT = Number(argOf('--limit', 400));
const OUT_DIR = argOf('--out', path.resolve('../../content/raw/gutenberg'));

// Subjects that produce GRE-shaped argued non-fiction, not narrative fiction.
// GRE humanities passages are an author arguing a case, not a primary document
// and not a narrative. The first run of this script matched "History" and
// returned the Declaration of Independence, which is the wrong shape entirely.
const WANTED = /(philosophy|economics|political science|sociology|ethics|aesthetics|criticism|essays|anthropolog|psycholog|science -- |evolution|logic|metaphysics|epistemolog|historiograph)/i;
const UNWANTED = /(fiction|poetry|drama|juvenile|periodical|songs|hymns|-- sources|speeches|correspondence|biograph|dictionar|encyclopedi|textbook|recipes|handbook)/i;

/**
 * RFC4180 parser over the whole file. The PG catalog has fields containing
 * embedded newlines, so splitting on line breaks corrupts records - that bug
 * silently produced garbage on the first run here.
 */
function parseCsv(text) {
  const rows = [];
  let row = [], cur = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') inQ = false;
      else cur += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
    else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.length > 1);
}

(async () => {
  await mkdir(OUT_DIR, { recursive: true });
  const gz = path.join(OUT_DIR, 'pg_catalog.csv.gz');
  const csv = path.join(OUT_DIR, 'pg_catalog.csv');

  const cached = await stat(csv).then((st) => st.size > 0).catch(() => false);
  if (cached && !argv.includes('--refresh')) {
    console.log(`Using cached catalog at ${csv} (pass --refresh to re-download)`);
  } else {
    console.log(`Downloading PG catalog (public domain) -> ${gz}`);
    const res = await get(CATALOG);
    await pipeline(Readable.fromWeb(res.body), createWriteStream(gz));
    console.log(`  ${((await stat(gz)).size / 1024 / 1024).toFixed(1)} MB compressed`);
    await pipeline(createReadStream(gz), createGunzip(), createWriteStream(csv));
  }
  const rows = parseCsv(await readFile(csv, 'utf8'));
  const header = rows[0];
  const idx = Object.fromEntries(header.map((h, i) => [h, i]));

  // NOTE: the catalog carries no Rights column (columns are
  // Text#,Type,Issued,Title,Language,Authors,Subjects,LoCC,Bookshelves).
  // Almost everything is public domain in the US, but PG does host some
  // copyright-restricted items, so each record is marked rightsVerified:false
  // and the text-fetch step must read the book header before use.
  const picks = [];
  for (const f of rows.slice(1)) {
    if (picks.length >= LIMIT) break;
    if (f[idx['Type']] !== 'Text') continue;
    if (f[idx['Language']] !== 'en') continue;
    const subjects = f[idx['Subjects']] ?? '';
    const shelves = f[idx['Bookshelves']] ?? '';
    if (/copyright/i.test(shelves)) continue;
    if (!WANTED.test(subjects) || UNWANTED.test(subjects)) continue;
    const id = f[idx['Text#']];
    if (!/^\d+$/.test(id)) continue;
    picks.push({
      gutenbergId: id,
      title: f[idx['Title']],
      authors: f[idx['Authors']],
      issued: f[idx['Issued']],
      locc: f[idx['LoCC']],
      subjects: subjects.split(';').map((x) => x.trim()).filter(Boolean).slice(0, 6),
      mirrorTextUrl: `${MIRROR}/${id.split('').slice(0, -1).join('/')}/${id}/${id}.txt`,
      license: 'public domain (US) - unverified per item',
      rightsVerified: false,
      note: 'Read the PG header before use to confirm public-domain status, then strip the header, footer and every Project Gutenberg reference; the PG name is a trademark.',
    });
  }

  const out = path.join(OUT_DIR, 'shortlist.jsonl');
  await writeJsonl(out, picks);
  await writeManifest(OUT_DIR, {
    source: 'gutenberg',
    fetchedAt: new Date().toISOString(),
    catalogUrl: CATALOG,
    catalogRows: rows.length - 1,
    shortlisted: picks.length,
    textFetchPolicy: `Fetch book text from ${MIRROR} only, with a delay between requests. Never crawl www.gutenberg.org - its robot policy results in an IP block.`,
    license: 'catalog is public domain; texts are public domain in the US; Project Gutenberg name is a trademark and must be stripped',
  });
  console.log(`\nShortlisted ${picks.length} of ${rows.length - 1} catalog rows -> ${out}`);
})().catch(die);
