/**
 * Repair typographic artifacts in collected passages.
 *
 * Source texts arrive with damage introduced upstream rather than by the
 * fetchers: a word broken across a printed line survives as "atten- tion", and
 * markup around a character can leave a stray space behind. A passage shown to
 * a test taker has to read cleanly, so these are repaired in place.
 *
 * Only repairs that cannot change meaning are performed:
 *
 *   - soft hyphenation: a lowercase letter, "- ", a lowercase letter, where the
 *     two fragments join into a single word. A real hyphenated compound is
 *     written "well-known" with no space, so it is untouched, and so is a dash
 *     used as punctuation, which is surrounded by spaces on both sides.
 *
 *     A suspended compound is the exception that makes this rule look wrong:
 *     "afferent- and efferent-biased regions" has a hanging hyphen on purpose,
 *     and joining it yields "afferentand". So the join is skipped whenever the
 *     word after the hyphen is a conjunction or preposition, which is never how
 *     the second half of a broken word begins.
 *   - hollow citation brackets. Stripping the markup from a journal article
 *     leaves the brackets of a reference list behind without the references:
 *     "across several Atlantic regions of Europe [,,-]". Only brackets holding
 *     nothing but commas, semicolons, dashes and spaces are removed, so a real
 *     bracketed aside survives.
 *   - pointers to exhibits the reader will never see, such as "(SI Appendix,
 *     Fig. S2 and Table S1)". A passage shown in a test has no figures attached,
 *     so a cross-reference to one is an instruction the reader cannot follow.
 *     Only parentheticals that open with an exhibit word are removed; an aside
 *     like "(e.g., hypoxia, increased temperature)" is left intact.
 *   - repeated whitespace, collapsed to one space, and the space a removed
 *     bracket leaves in front of punctuation.
 *
 * Deliberately NOT repaired: the long-s damage in the Wollstonecraft passages,
 * where "ſociety" was flattened to "s ociety". Reconstructing it would mean
 * guessing at fragments like "s ts" and "s m", and a wrong guess puts a
 * misspelling in front of a test taker. Those passages are excluded from
 * authoring instead; the real fix is to map U+017F before stripping markup and
 * fetch them again.
 *
 * Usage:
 *   node tools/fetch/clean-passages.mjs --dry-run
 *   node tools/fetch/clean-passages.mjs
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const RAW = join(here, '..', '..', 'content', 'raw');

/** Repair hyphenation and hollow citation brackets, leaving real content alone. */
export function cleanText(text) {
  return String(text)
    .replace(/([a-z])-\s+(?!(?:and|or|nor|but|to|for|of|in|the|a)\b)([a-z])/g, '$1$2')
    .replace(/\[[\s,;\u2013\u2014-]*\]/g, '')
    .replace(/\(\s*(?:SI Appendix|Supplementary|Supplemental|Extended Data|Figs?\.|Figure|Tables?|Table)\b[^()]*\)/gi, '')
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function main(argv) {
  const dry = argv.includes('--dry-run');
  if (!existsSync(RAW)) {
    console.error(`no such directory: ${RAW}`);
    process.exit(1);
  }
  let repaired = 0;
  for (const source of readdirSync(RAW)) {
    const file = join(RAW, source, 'passages.jsonl');
    if (!existsSync(file)) continue;
    const lines = readFileSync(file, 'utf8').split('\n');
    const out = lines.map((line) => {
      if (!line.trim()) return line;
      const p = JSON.parse(line);
      const cleaned = cleanText(p.text);
      if (cleaned === p.text) return line;
      repaired++;
      console.log(`${p.id}: repaired`);
      return JSON.stringify({ ...p, text: cleaned });
    });
    if (!dry && repaired) writeFileSync(file, out.join('\n'), 'utf8');
  }
  console.log(dry ? `${repaired} passage(s) would be repaired` : `${repaired} passage(s) repaired`);
}

// argv[1] is absent when this module is imported by `node --input-type=module -e`,
// so guard it rather than letting pathToFileURL throw on undefined.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
