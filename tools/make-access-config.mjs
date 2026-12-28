/**
 * Generate the access allow-list the app checks on load.
 *
 * WHAT THIS IS, AND WHAT IT IS NOT
 *
 * This is a lock on the front door of a house whose walls are glass. The site
 * is static, so the check runs in the visitor's own browser: anyone who opens
 * the developer tools, or who simply requests the JavaScript bundle and the
 * generated content directly, walks straight past it. It keeps out somebody who
 * follows the link. It does not keep out anybody who is trying.
 *
 * Addresses are stored as salted SHA-256 hashes rather than in the clear, so
 * that a public repository does not publish the owner's home network. Be clear
 * about how much that buys: IPv4 has only about four billion addresses and a
 * /24 prefix only about sixteen million, so an attacker who wants the plaintext
 * can brute-force the hash in minutes. It hides the address from a reader, not
 * from an adversary.
 *
 * It allow-lists network PREFIXES, not single addresses, because a single
 * address is not stable. A home connection's IPv4 is reassigned on reconnect,
 * and an IPv6 interface identifier is a privacy address that the operating
 * system rotates, often daily. Matching on the IPv4 /24 and the IPv6 /64
 * survives both.
 *
 * Usage, from the repository root:
 *   node tools/make-access-config.mjs            # use this machine's addresses
 *   node tools/make-access-config.mjs 49.36.177.176 2405:201:4030:a07b::
 *   node tools/make-access-config.mjs --off      # disable the gate
 */
import { createHash, randomBytes } from 'node:crypto';
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '..');
const OUT = join(ROOT, 'app', 'public', 'access.json');

/** The IPv4 /24 that an address belongs to, e.g. 49.36.177.176 -> 49.36.177. */
export function ipv4Prefix(ip) {
  const parts = ip.trim().split('.');
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return null;
  return parts.slice(0, 3).join('.');
}

/**
 * The IPv6 /64 an address belongs to, as four normalised hextets.
 *
 * Written out rather than compared as text because the same prefix has many
 * spellings: 2405:201:4030:a07b, 2405:0201:4030:a07b and 2405:201:4030:a07b::
 * are one network, and a textual comparison would reject two of the three.
 */
export function ipv6Prefix(ip) {
  const raw = ip.trim().toLowerCase().split('%')[0];
  if (!raw.includes(':')) return null;
  const [head, tail = ''] = raw.split('::');
  const headParts = head ? head.split(':').filter(Boolean) : [];
  const tailParts = tail ? tail.split(':').filter(Boolean) : [];
  const missing = 8 - headParts.length - tailParts.length;
  if (missing < 0) return null;
  const full = [...headParts, ...Array(raw.includes('::') ? missing : 0).fill('0'), ...tailParts];
  if (full.length !== 8) return null;
  return full.slice(0, 4).map((h) => parseInt(h, 16).toString(16)).join(':');
}

export function hashPrefix(prefix, salt) {
  return createHash('sha256').update(`${salt}:${prefix}`).digest('hex');
}

async function detect() {
  const get = async (url) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`${url} -> ${res.status}`);
    return (await res.json()).ip;
  };
  const out = [];
  for (const url of ['https://api.ipify.org?format=json', 'https://api64.ipify.org?format=json']) {
    try { out.push(await get(url)); } catch { /* one family may be unavailable */ }
  }
  return [...new Set(out)];
}

function main(argv) {
  if (argv.includes('--off')) {
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, JSON.stringify({ enabled: false, salt: '', allow: [] }, null, 2));
    console.log(`gate disabled -> ${OUT}`);
    return;
  }

  // Keep the existing salt so that re-running does not invalidate entries that
  // were added from another machine.
  let salt = randomBytes(16).toString('hex');
  if (existsSync(OUT)) {
    try {
      const prev = JSON.parse(readFileSync(OUT, 'utf8'));
      if (prev.salt) salt = prev.salt;
    } catch { /* unreadable: start fresh */ }
  }

  const given = argv.filter((a) => !a.startsWith('--'));
  return (given.length ? Promise.resolve(given) : detect()).then((addresses) => {
    if (!addresses.length) {
      console.error('could not determine any public address; pass one as an argument');
      process.exit(1);
    }

    const prefixes = [];
    for (const ip of addresses) {
      const v4 = ipv4Prefix(ip);
      const v6 = v4 ? null : ipv6Prefix(ip);
      const prefix = v4 ?? v6;
      if (!prefix) { console.error(`not an address: ${ip}`); continue; }
      prefixes.push({ ip, family: v4 ? 'ipv4 /24' : 'ipv6 /64', prefix });
    }
    if (!prefixes.length) process.exit(1);

    const existing = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')).allow ?? []) : [];
    const allow = [...new Set([...existing, ...prefixes.map((p) => hashPrefix(p.prefix, salt))])];

    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, JSON.stringify({ enabled: true, salt, allow }, null, 2));

    for (const p of prefixes) console.log(`allowed ${p.family.padEnd(9)} ${p.prefix}  (from ${p.ip})`);
    console.log(`${allow.length} prefix hash(es) -> ${OUT}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv.slice(2));
}
