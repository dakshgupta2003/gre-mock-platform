# Content fetchers

Four scripts, no dependencies, Node 18+. Each one writes into its own directory
under `content/raw/` and drops a `MANIFEST.json` recording what was pulled, from
where, and under what licence.

Run them from this directory.

```
node fetch-europepmc.mjs --per-topic 12        # CC BY / CC0 science passages
node fetch-wikisource.mjs --per-work 4         # public-domain humanities passages
node fetch-wordnet.mjs                         # Open English WordNet (CC BY 4.0)
node fetch-gutenberg-catalog.mjs --limit 600   # public-domain book shortlist
```

## What each one does

**`fetch-europepmc.mjs`** — searches Europe PMC with a licence filter baked into
the query (`LICENSE:"cc by" OR LICENSE:"cc0"`), so no restrictively licensed
article can enter the set. It prefers plain-language summary sections (eLife
digest, PLOS author summary, PNAS significance), then introduction and
discussion sections, because results sections narrate procedure and do not read
like GRE passages. Three filters run on every candidate: length and shape
(110-460 words, sentence-bearing), argumentative register (rejects first-person
procedural narration, requires at least one hedge or contrast marker), and
accessibility (rejects undefined acronyms, strain codes like `CyHV-3`, bare
statistics, and citation residue).

**`fetch-wikisource.mjs`** — pulls chapters of ten public-domain works whose
register matches GRE humanities and social-science passages (Mill, Emerson,
Darwin, Veblen, Wollstonecraft, James, Keynes, Russell). It uses
`action=parse`, not `prop=extracts`: Wikisource does not have the TextExtracts
extension enabled, so `prop=extracts` silently returns empty strings. The same
three filters apply.

**`fetch-wordnet.mjs`** — downloads the Open English WordNet release (CC BY 4.0,
about 12 MB compressed). This is the lexical base for generating Sentence
Equivalence items, which need two words producing *equivalent sentence meaning*
— a synset relation, not a synonym-list relation.

**`fetch-gutenberg-catalog.mjs`** — downloads the public-domain PG catalog and
shortlists English argued non-fiction. It fetches no book text. Project
Gutenberg's robot policy blocks automated access to `www.gutenberg.org` and
directs bulk users to mirrors, so the shortlist emits mirror URLs
(`aleph.gutenberg.org`) for a separate, slow text-fetch step.

## Rules these scripts follow

- **Polite crawling.** Every multi-request loop is sequential with a delay
  (700-2500 ms). `lib.mjs` honours `Retry-After` on 429 and 503.
- **Licence provenance is mandatory.** Every record carries
  `source { name, url, license, attribution, retrievedAt }`. Nothing is written
  without it.
- **A blocked host is not a dead source.** `BlockedHostError` distinguishes
  "this machine's network allowlist refused the connection" from "the service is
  down", so a sandbox refusal is never mistaken for a bad source.
- **No ETS content.** None of these scripts touches ETS material. See
  `content/sources/SOURCES.md` section E.

## Known environment limits

Six hosts return `curl: (43)` / fetch failure from this machine's sandboxed
shell: `en.wikipedia.org`, `api.worldbank.org`, `ourworldindata.org`,
`doaj.org`, `api.github.com`, `gutendex.com`. That is the sandbox allowlist, not
the services. Europe PMC, Wikisource, `www.gutenberg.org` (catalog file),
`standardebooks.org` and `en-word.net` all work from the same shell. The Data
Interpretation fetcher for World Bank and OWID therefore has to run outside the
sandbox, which is why it is not written yet.

## Caveat on everything these produce

These scripts collect **passages and lexical data**, not questions. Every
passage still needs its questions written. The one source that produces finished,
guaranteed-correct questions is the quant template engine, which has no external
dependency and is not in this directory.
