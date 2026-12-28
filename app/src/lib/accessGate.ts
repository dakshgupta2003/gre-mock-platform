/**
 * Front-door check on the visitor's network.
 *
 * Read tools/make-access-config.mjs for what this does and does not achieve.
 * In short: the site is static, so this check runs on the visitor's machine and
 * anyone who opens the developer tools or requests the bundle directly bypasses
 * it. It is a closed door, not a locked one.
 *
 * It matches on network prefix rather than exact address, because neither of a
 * home connection's addresses is stable: the IPv4 is reassigned on reconnect
 * and the IPv6 interface identifier is a privacy address the operating system
 * rotates. The prefix survives both.
 */

export type GateResult =
  | { state: 'open' }
  | { state: 'blocked'; seen: string | null }
  | { state: 'unreachable'; reason: string };

interface AccessConfig {
  enabled: boolean;
  salt: string;
  allow: string[];
}

/** The IPv4 /24, e.g. 49.36.177.176 -> 49.36.177. */
function ipv4Prefix(ip: string): string | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return null;
  return parts.slice(0, 3).join('.');
}

/** The IPv6 /64 as four normalised hextets. Must mirror the generator exactly. */
function ipv6Prefix(ip: string): string | null {
  const raw = ip.trim().toLowerCase().split('%')[0];
  if (!raw.includes(':')) return null;
  const [head, tail = ''] = raw.split('::');
  const headParts = head ? head.split(':').filter(Boolean) : [];
  const tailParts = tail ? tail.split(':').filter(Boolean) : [];
  const missing = 8 - headParts.length - tailParts.length;
  if (missing < 0) return null;
  const full = [...headParts, ...(raw.includes('::') ? Array(missing).fill('0') : []), ...tailParts];
  if (full.length !== 8) return null;
  return full.slice(0, 4).map((h) => parseInt(h, 16).toString(16)).join(':');
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Ask a public endpoint what address this visitor appears to be using. */
async function detectAddress(): Promise<string> {
  const res = await fetch('https://api64.ipify.org?format=json', {
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`ipify returned ${res.status}`);
  const { ip } = (await res.json()) as { ip: string };
  if (!ip) throw new Error('ipify returned no address');
  return ip;
}

export async function checkAccess(baseUrl: string): Promise<GateResult> {
  let config: AccessConfig;
  try {
    const res = await fetch(`${baseUrl}access.json`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`access.json returned ${res.status}`);
    config = (await res.json()) as AccessConfig;
  } catch {
    // No list means no gate. Failing open here is deliberate: a missing config
    // is a deployment mistake, and locking the owner out of their own app over
    // one would be worse than serving it.
    return { state: 'open' };
  }

  if (!config.enabled || !config.allow?.length) return { state: 'open' };

  let address: string;
  try {
    address = await detectAddress();
  } catch (e) {
    // The address lookup is a third-party service. If it is down or blocked,
    // say so plainly rather than pretending the visitor is unauthorised.
    return { state: 'unreachable', reason: e instanceof Error ? e.message : String(e) };
  }

  const prefix = ipv4Prefix(address) ?? ipv6Prefix(address);
  if (!prefix) return { state: 'blocked', seen: address };

  const hash = await sha256Hex(`${config.salt}:${prefix}`);
  return config.allow.includes(hash) ? { state: 'open' } : { state: 'blocked', seen: address };
}
