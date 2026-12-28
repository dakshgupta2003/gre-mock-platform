# GRE mock test platform

A local-first, single-user web app for GRE General Test practice, in the current
ETS format. No ETS material is reproduced anywhere.

**Live:** https://dakshgupta2003.github.io/gre-mock-platform/

## Run it

```
npm install --prefix app
npm run dev --prefix app
```

Then open http://localhost:5173.

## Publishing it

GitHub Pages serves this repository's `docs/` folder on the `main` branch. To
update the published site, rebuild and copy:

```
npm run build:pages --prefix app
```

then replace `docs/` with the contents of `app/dist/`, keeping `docs/.nojekyll`,
and commit. The separate `build:pages` script exists because Pages serves a
project site from a subpath: an ordinary `npm run build` produces asset URLs
rooted at `/`, which 404 there and leave a blank page.

Attempts are stored in the browser, so the published site keeps its own history,
separate from anything recorded against localhost.

## The network gate

The published copy checks the visitor's network on load and shows a refusal
screen to anything not on the allow-list.

**Be clear about what this is.** The site is static, so the check runs in the
visitor's own browser. Anyone who opens the developer tools, or who simply
requests `assets/index-*.js` directly, walks straight past it. It is a closed
door, not a locked one. For a lock, the check has to happen before the files are
sent, which needs something in front of them &mdash; Cloudflare Access on a
private repository, for instance.

Addresses are stored as salted SHA-256 hashes so that a public repository does
not publish a home network in the clear. That is worth less than it sounds:
IPv4 has about four billion addresses and a /24 about sixteen million, so the
plaintext is recoverable by brute force in minutes. It hides the address from a
reader, not from an adversary.

It allow-lists network **prefixes**, not single addresses, because a single
address is not stable. A home IPv4 is reassigned on reconnect, and an IPv6
interface identifier is a privacy address the operating system rotates, often
daily. Matching the IPv4 /24 and the IPv6 /64 survives both. Both families are
registered, because a browser may reach the site over either &mdash; this one
connects over IPv6, so an IPv4-only list would have locked out the very machine
it was meant to admit.

**A different network means no access**, by design. That includes a phone on
mobile data, another Wi-Fi network, and this network after the ISP moves it to a
different range. The refusal screen prints the address it saw so it can be added.

```
node tools/make-access-config.mjs             # allow the machine running this
node tools/make-access-config.mjs 203.0.113.9 # allow a specific address
node tools/make-access-config.mjs --off       # turn the gate off
```

Then rebuild and redeploy as above. Two failure modes are deliberately open
rather than closed: a missing `access.json`, and a failure of the third-party
address lookup, which shows an explanatory screen instead of a refusal. Locking
the owner out over a deployment slip or someone else's outage would be worse
than serving the page.

If you change the question bank or the word list, rebuild the generated content
first:

```
node tools/generate/verbal/build-lexicon.mjs
node tools/import/import-bank.mjs --strict
```

## What the test looks like

The format follows the ETS structure page (verified 2026-12-26):

| Measure | Questions | Time |
|---|---|---|
| Analytical Writing | one "Analyze an Issue" task | 30 minutes |
| Verbal Reasoning (2 sections) | 12, then 15 | 18 min, 23 min |
| Quantitative Reasoning (2 sections) | 12, then 15 | 21 min, 26 min |

Writing is always first; the four Verbal and Quantitative sections follow in a
random order, with each measure's second section kept after its first because
that is the adaptive one. Total about 1 hour 58 minutes. There is no scheduled
break: the pre-2023 ten-minute break no longer exists.

Implemented: free navigation within a section, answer changes, Mark and Review,
the in-section review screen, the on-screen calculator in Quant only, an
absolute-deadline timer, section-level adaptive routing, a score report with
per-type and per-area breakdowns and pacing flags, and full post-test answer
review with explanations.

## Practising one section

A full mock is just under two hours, which is the wrong unit for daily work.
The home screen also starts a single section: pick the measure, the length (both
the 12-question and the 15-question forms are real), and the difficulty.

The section is built by the same code a mock uses, at the same length and on the
same clock, so a drill is not an easier variant. Two things differ, and both are
stated in its report:

- **You choose the difficulty.** Adaptive routing decides a second section from a
  first, and a drill has only one section, so there is nothing to route from.
- **Only the measure you drilled is scored.** The report shows that one card.
  An untouched measure would otherwise read "130 est., 0 of 0 correct", which is
  a score for work that was never set.

Drills are saved alongside mocks and are reopenable the same way; the history
table names which section each was. Starting anything abandons an attempt already
in progress, because a second open attempt would also claim to be resumable while
the first one's deadline kept running.

## Where questions come from

**Quantitative** — 38 parametrised templates in `tools/generate/templates/`.
The answer key is computed by the same code that builds the stem, so a key
cannot disagree with its question. Indeterminate comparisons must supply two
witnesses proving the relationship cannot be determined. Every test gets fresh
numbers. See `tools/generate/README.md`.

**Text Completion and Sentence Equivalence** — generated from sentence frames
written for this project, filled from a curated 304-word GRE-level list. Open
English WordNet (CC BY 4.0) supplies the synonymy, and three properties are
verified per item: the two Sentence Equivalence keys share a synset; no
distractor is synonymous with a key; no two distractors are synonymous with each
other. See `tools/generate/verbal/`.

**Reading Comprehension** — hand-written against collected passages, in
`content/banks/`. These cannot be generated: a question has to be written
against the argument of its own passage. There are 104 of them over 37 of the 86
collected passages, covering single-answer, multi-select and select-in-passage,
each with an explanation that also says why each wrong choice is wrong. A test
delivers 14 (six in the first verbal section, eight in the second), so the pool
supports roughly seven tests before a passage repeats.

Three tools keep that bank honest, and all three exist because hand-authoring
goes wrong in predictable ways:

- `tools/import/resolve-sentences.mjs` turns a quoted fragment into the sentence
  index a select-in-passage answer needs, because typing that index by hand is
  how an off-by-one marks the wrong sentence correct.
- `tools/import/shuffle-choices.mjs` spreads the keys across the choice
  positions. Anyone drafting a question writes the right answer first: before
  this ran, 79 of 81 single-answer keys sat on choice A, so "always pick the
  first option" would have scored 98%. It also rewrites the letters inside each
  explanation, so the prose still points at the choice it was written about.
- `tools/fetch/clean-passages.mjs` repairs artifacts the sources arrive with:
  words broken across a printed line, hollow citation brackets, and pointers to
  figures the reader never sees.

**Analytical Writing** — Issue prompts written for this project. ETS publishes
its own pool and the app links to it, but none of that text is stored here.

Full source audit with licences and verdicts: `content/sources/SOURCES.md`.

## Verify it

```
node tools/generate/verify-templates.mjs --per-template 250 --sections 60
node tools/generate/verbal/cli-se.mjs --count 10
node tools/generate/verbal/cli-tc.mjs --count 10
node tools/import/import-bank.mjs --strict
npm run typecheck --prefix app
```

After authoring new questions, also run:

```
node tools/import/resolve-sentences.mjs
node tools/import/shuffle-choices.mjs --audit
node tools/import/shuffle-choices.mjs
```

The `--audit` step prints every bare A&ndash;E in every explanation with its
context. Read them before reordering: the reorder treats each one as a reference
to a choice, so a bare "A" used as the indefinite article would be rewritten into
a different letter. Of the 455 tokens in this bank, exactly one was an article.

Latest run: 5,850 quant items and 30 of 30 sections clean; 400 of 400 Sentence
Equivalence and 400 of 400 Text Completion items valid; bank import strict-clean
at 104 questions over 37 passages; app typecheck and build clean. A full test
driven end to end in the browser delivered 6 Reading Comprehension of 12 in
verbal section 1 and 8 of 15 in section 2, with no repeats between them, and the
review screen showed the key in green, the chosen answer in red, and the
explanation's letters pointing at the right choices.

## Geometry figures

Geometry items carry a generated SVG diagram, built by `tools/generate/figures.mjs`
from the same values that render the stem, so a figure cannot disagree with its
question. They follow ETS's convention: drawn to scale for lines and angles, with
a "Figure not drawn to scale" note only where that is impossible, as on a solid
drawn in perspective. Coordinate planes are always to scale.

Seven of the nine geometry templates have one. `geo.qc-triangle-inequality`
deliberately has none: it asks about a third side the given information does not
fix, so drawing any particular length would contradict its answer, which is that
the relationship cannot be determined.

The item validator checks each figure for a viewBox, an `<svg>` root, a `<title>`
for screen readers, and the absence of `NaN` or `undefined` — a bad number in an
SVG path throws nothing and simply draws the wrong shape.

## What this is not

**Scaled scores are estimates.** ETS does not publish its raw-to-scaled
conversion, and the real conversion depends on the exact section pair delivered.
The 130&ndash;170 figures come from a table invented for this app
(`app/src/lib/scaleTable.ts`), labelled as an estimate wherever it is shown.
Raw counts and the per-area breakdown are the honest signal.

**Adaptive routing thresholds are a guess.** ETS publishes that section-level
routing happens, not the rule. The thresholds are config values in
`app/src/lib/scaleTable.ts`.

**The Reading Comprehension pool repeats after about seven tests.** 104
questions over 37 passages is enough for a verbal section to be half
passage-based, as the real one is, but not enough to practise indefinitely. The
app reports how many passages have questions on its home screen, and emits a
build warning if a section cannot be filled.

**Nine collected passages are unusable and excluded.** The four Wollstonecraft
passages lost their long s in transcription, so "society" reads as "s ociety";
reconstructing it would mean guessing at fragments like "s ts", which risks
putting a misspelling in front of you. Five Europe PMC passages had author names
stripped with their citations, leaving sentences like "demonstrates that
exclusionary orientations are not confined". Both need a fetcher fix, not a text
patch.

**Difficulty tags are not calibrated.** They should be
re-tagged from real accuracy data once there are attempts to learn from.

**Difficulty tags are authored judgement**, not calibration, and ETS's own
scoring makes that matter less than it looks: "Within each section, all
questions contribute equally to the final score," so difficulty affects the
score through section-level routing and equating, never through per-question
weighting.

## Layout

```
app/                     Vite + React + TypeScript + Tailwind + Dexie
tools/generate/          quant template engine and verifier
tools/generate/verbal/   lexicon builder, SE/TC generators, AWA prompts
tools/fetch/             passage and WordNet fetchers
tools/import/            bank schema, validator, bundler
content/sources/         licence audit and machine-readable registry
content/banks/           authored questions
content/raw/             fetched passages and corpora
content/generated/       built lexicon, bank bundle, attributions
gre-mock-platform-design.md   the design document
```
