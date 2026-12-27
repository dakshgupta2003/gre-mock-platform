// Shared helpers for the content fetchers. No dependencies; Node 18+.
import { createWriteStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const UA = 'gre-practice-bank/0.1 (personal study tool; contact: local user)';

/**
 * fetch with retry and a clear distinction between "the service is down" and
 * "this machine's sandbox refused the connection". The second case is not a
 * problem with the source, so it must not be reported as one.
 */
export async function get(url, { retries = 3, json = false, text = false } = {}) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } });
      if (res.status === 429 || res.status === 503) {
        const wait = Number(res.headers.get('retry-after')) * 1000 || 5000 * attempt;
        if (attempt < retries) { await sleep(wait); continue; }
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      if (json) return await res.json();
      if (text) return await res.text();
      return res;
    } catch (err) {
      lastErr = err;
      const msg = String(err?.cause?.code ?? err?.message ?? err);
      if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED|CERT|bad argument|fetch failed/i.test(msg)) {
        throw new BlockedHostError(url, msg);
      }
      if (attempt < retries) await sleep(1200 * attempt);
    }
  }
  throw lastErr;
}

export class BlockedHostError extends Error {
  constructor(url, detail) {
    super(
      `Could not reach ${new URL(url).host}. This is most likely the sandbox/network ` +
      `allowlist on this machine refusing the connection, not the source being down. ` +
      `Re-run outside the sandbox, or fetch this source manually. (${detail})`
    );
    this.name = 'BlockedHostError';
    this.host = new URL(url).host;
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Polite sequential crawl: never hammer a source. */
export async function throttled(items, fn, delayMs = 800) {
  const out = [];
  for (const [i, item] of items.entries()) {
    out.push(await fn(item, i));
    if (i < items.length - 1) await sleep(delayMs);
  }
  return out;
}

export function countWords(s) {
  return (s.trim().match(/\S+/g) ?? []).length;
}

/** Strip XML/HTML tags, collapse whitespace, decode the few entities that matter. */
export function stripTags(xml) {
  return xml
    .replace(/<xref[\s\S]*?<\/xref>/g, '')
    .replace(/<sup>[\s\S]*?<\/sup>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#x[0-9a-f]+;|&#\d+;/gi, '')
    .replace(/\(\s*[,;.\s]*\)/g, '')      // empty () left where <xref> was removed
    .replace(/\[\s*[,;.\s]*\]/g, '')
    .replace(/\s+([,.;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * GRE Reading Comprehension passages run roughly 100-450 words and are a single
 * argued stretch of prose. Filter for that shape.
 */
export function isPassageShaped(text) {
  const w = countWords(text);
  if (w < 110 || w > 460) return false;
  if (/^(fig|table|supplementary|data availability|funding|acknowledg)/i.test(text)) return false;
  if ((text.match(/\d/g) ?? []).length / text.length > 0.08) return false; // table-ish
  if (!/[.!?]\s/.test(text)) return false;
  return true;
}

export async function writeJsonl(outPath, records) {
  await mkdir(path.dirname(outPath), { recursive: true });
  const stream = createWriteStream(outPath, { encoding: 'utf8' });
  for (const r of records) stream.write(JSON.stringify(r) + '\n');
  await new Promise((res, rej) => { stream.end(res); stream.on('error', rej); });
  return records.length;
}

export async function writeManifest(dir, manifest) {
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
}

export function die(err) {
  console.error('\n' + (err instanceof BlockedHostError ? err.message : (err?.stack ?? err)));
  process.exit(1);
}

/**
 * Pull paragraphs that sit inside a section whose <title> matches `titleRe`,
 * plus <abstract> when asked for. Regex-based because the fetchers carry no
 * dependencies; JATS is regular enough at this depth.
 */
export function sectionParagraphs(xml, titleRe) {
  const out = [];
  if (titleRe.test('abstract')) {
    for (const m of xml.matchAll(/<abstract[\s\S]*?<\/abstract>/g)) {
      for (const p of m[0].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)) out.push(stripTags(p[1]));
    }
  }
  for (const sec of xml.matchAll(/<sec\b[^>]*>([\s\S]*?)<\/sec>/g)) {
    const title = /<title[^>]*>([\s\S]*?)<\/title>/.exec(sec[1]);
    if (!title || !titleRe.test(stripTags(title[1]))) continue;
    for (const p of sec[1].matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)) out.push(stripTags(p[1]));
  }
  return out;
}

/**
 * GRE passages make a claim and qualify it. Reject first-person procedural
 * narration, which is what a results section is made of.
 */
export function isArgumentative(text) {
  if (/^(we|our|here we|in this (study|paper|work)|to (test|assess|determine))\b/i.test(text)) return false;
  const proceduralHits = (text.match(/\b(we (then|next|also|further)?\s?(analyz|measur|test|calculat|perform|comput|observ|found)|figure \d|table \d|p\s?[<=]\s?0?\.\d)/gi) ?? []).length;
  if (proceduralHits >= 2) return false;
  const hedges = /\b(however|although|whereas|suggest|appears|arguably|nonetheless|paradox|contrary|implies|thus|therefore|yet)\b/gi;
  return (text.match(hedges) ?? []).length >= 1;
}

/**
 * GRE passages are written for an educated general reader: no undefined
 * acronyms, no strain codes, no bare statistics. Reject specialist prose that
 * a test-taker could not reasonably parse cold.
 */
export function isAccessibleProse(text) {
  const tokens = text.match(/[A-Za-z0-9-]+/g) ?? [];
  const acronyms = new Set(tokens.filter((t) => /^[A-Z]{2,6}s?$/.test(t) && !['DNA','RNA','USA','UK','US','AIDS','HIV'].includes(t)));
  if (acronyms.size > 1) return false;
  if (tokens.some((t) => /[A-Za-z]/.test(t) && /\d/.test(t) && t.length > 2)) return false; // GC3s, CyHV-3
  const numeric = (text.match(/\b\d+([.,]\d+)?\b/g) ?? []).length;
  if (numeric > 6) return false;
  if (/\b(p|r|n)\s?[<=>]\s?\d/i.test(text)) return false;
  if (/\b(et al|cf\.|ibid)\b/i.test(text)) return false;
  return true;
}
