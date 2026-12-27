# GRE Mock Test Platform — Design Document

Status: draft for review. No code written yet.
Scope: a single-user, local-first web app for personal GRE General Test practice.
Date of research: 2026-12-25.

---

## 1. Official ETS format (verified)

All figures below are taken from ETS's own published pages, not from third-party prep sites. Third-party sites (Magoosh, Kaplan, Princeton Review) report the same numbers, usually summed per measure (Verbal 41 minutes, Quant 47 minutes).

### 1.1 Section structure and timing (in effect since September 22, 2023)

Total test time is about 1 hour 58 minutes, across five sections.

| Measure | Questions | Time |
|---|---|---|
| Analytical Writing (1 section) | One "Analyze an Issue" task | 30 minutes |
| Verbal Reasoning (2 sections) | Section 1: 12, Section 2: 15 | Section 1: 18 min, Section 2: 23 min |
| Quantitative Reasoning (2 sections) | Section 1: 12, Section 2: 15 | Section 1: 21 min, Section 2: 26 min |

Totals: 27 Verbal questions in 41 minutes, 27 Quantitative questions in 47 minutes, plus the 30-minute essay.

### 1.2 Section order

- Analytical Writing is always first.
- The Verbal and Quantitative sections may appear in any order after it. There are therefore several valid orderings (for example V1-Q1-V2-Q2, Q1-Q2-V1-V2, V1-Q1-Q2-V2). The app will randomize the order of the four V/Q sections per attempt, with an option to pin a fixed order for drilling.
- No scheduled break appears in ETS's current five-section table. The pre-2023 format had a 10-minute break after the third section; that is gone. The app will show a short, untimed "next section" transition screen between sections, and offer an optional configurable break (default off, since the real test has none) so practice can stay faithful.
- Live tests may also include an unidentified unscored section or an identified research section (research always last). These are not part of the published five-section timing and will not be simulated by default; an optional "add an unscored experimental section" toggle is cheap to support and mirrors real test-day fatigue.

### 1.3 Section-level adaptivity

- Verbal and Quant are section-level adaptive, not question-level.
- The first section of each measure is of average difficulty.
- The difficulty of the second section of that measure depends on overall performance on the first.
- Scoring considers both the number of correct answers across the two sections and the difficulty of the sections delivered.

### 1.4 Test-taker features that must be reproduced

- Skip questions within a section, and answer them in any order.
- Move forward and backward freely within a section; change or edit answers.
- "Mark" and "Review" features: tag a question, skip it, come back if time remains.
- A review screen listing every question in the section with answered/marked status.
- An on-screen calculator, in the Quantitative sections only.
- No navigation back to a previous section once it is submitted.

### 1.5 Question types

Verbal Reasoning (three types; about half the measure is passage-based):
- Reading Comprehension — select one answer, select one or more answers (all correct choices required for credit, no partial credit), and select-in-passage (click a sentence).
- Text Completion — one, two, or three blanks; 5 choices for a single blank, 3 choices per blank for two- and three-blank items; all blanks must be correct, no partial credit.
- Sentence Equivalence — one blank, 6 choices, select exactly 2; both must be correct, no partial credit.

Quantitative Reasoning (four types):
- Quantitative Comparison — fixed four choices (A: Quantity A greater; B: Quantity B greater; C: equal; D: cannot be determined).
- Multiple choice, select one answer.
- Multiple choice, select one or more answers (sometimes with a stated number to select).
- Numeric Entry — type an integer or decimal, or a fraction into a two-box numerator/denominator field.
- Data Interpretation sets: not a fifth type, but a group of the above hung off a shared table, chart, or graph.

Content areas for Quant: arithmetic, algebra, geometry, data analysis. No trigonometry, calculus, or proof.

### 1.6 Scoring

- Verbal Reasoning: 130–170, 1-point increments.
- Quantitative Reasoning: 130–170, 1-point increments.
- Analytical Writing: 0–6, half-point increments, holistic 6-point rubric (official scoring uses a human rater plus the e-rater engine).
- "NS" (No Score) is reported for a measure where no question was answered.
- Scales are unchanged from the longer pre-2023 test.

Important limitation to state up front: ETS does not publish its raw-to-scaled conversion tables, and the real conversion depends on the difficulty of the specific section pair delivered. Any scaled score this app reports is an **estimate from a configurable lookup table**, and the score report will say so on its face. The honest primary outputs are raw correct counts, accuracy per question type, accuracy per content area, and time per question.

### 1.7 Sources

- https://www.ets.org/gre/test-takers/general-test/prepare/test-structure.html
- https://www.ets.org/gre/test-takers/general-test/prepare/content/verbal-reasoning.html
- https://www.ets.org/gre/test-takers/general-test/prepare/content/quantitative-reasoning.html
- https://www.ets.org/gre/test-takers/general-test/prepare/content/analytical-writing/scoring.html
- https://www.ets.org/gre/score-users/about/general-test/scoring.html
- https://www.ets.org/gre/test-takers/general-test/prepare/powerprep.html
- https://www.eu.ets.org/pdfs/gre/gre-info-bulletin.pdf

One caution found during research: an older ETS "shorter GRE" FAQ PDF for score users lists 27 questions per measure in a single block with 41 and 47 minutes. That is consistent in totals but describes the measure, not the two-section split. The test-structure page above is the figure of record.

---

## 2. Non-goals

- No multi-user accounts, classes, or sharing. One person, one browser.
- No real essay scoring engine. The essay is captured, timed, and presented alongside the official public score-level descriptions for self-assessment; optionally an LLM can be asked for rubric-aligned feedback, clearly labeled as unofficial.
- No claim of score prediction accuracy.
- No reproduction or redistribution of ETS test content.

---

## 3. Proposed architecture

### 3.1 Tech stack

| Layer | Choice | Why |
|---|---|---|
| Build | Vite | Fast, zero-config for a single-page app. |
| Language | TypeScript, strict | The question model is a discriminated union; the type checker is what keeps 9 question types honest. |
| UI | React 18 | Familiar, good keyboard and focus handling. |
| Styling | Tailwind CSS | The real test UI is plain: fixed header with timer and section label, body, fixed footer with navigation. Utility CSS matches that quickly. |
| State | One reducer per attempt (`useReducer` or Zustand) | The attempt is a state machine; a single reducer with an event log makes it replayable and testable. |
| Persistence | IndexedDB via Dexie | Holds the question bank, attempts in progress, and past score reports. Survives a refresh or a crash mid-section. |
| Math rendering | KaTeX | Quant stems need real notation. |
| Validation | Zod | Shared schema for runtime import validation and compile-time types. |
| Charts | None initially; a small SVG or Recharts later | Score report needs only bars and a trend line. |
| Tests | Vitest plus Testing Library; Playwright for one full end-to-end run | Timer and scoring logic must be unit-tested; one e2e test walks a whole mock. |
| Backend | None in v1 | A single user on one machine needs no server. Everything is static files plus IndexedDB, so it can be hosted on GitHub Pages or opened from disk. |

Optional v2 backend, only if practice is wanted across two devices: a small Node (Fastify) plus SQLite service exposing the same JSON shapes, with the client falling back to IndexedDB when offline. The data model below is written so this swap does not change the client.

Why not Next.js: there is nothing to render on a server and no SEO to win; a client-only SPA keeps the timer authoritative in one place.

### 3.2 Data model

Content entities, all stored as JSON documents.

```
Passage        id, type ('reading' | 'di_stimulus'), title?, html, wordCount,
               source { name, url, license, attribution, retrievedAt }

Question       id, measure ('verbal' | 'quant'), type (see union below),
               difficulty ('easy' | 'medium' | 'hard'),
               contentArea (e.g. 'algebra', 'rc_inference', 'vocab_in_context'),
               passageId?, setId?, stemHtml, choices[], answer, explanationHtml?,
               calculatorAllowed, tags[], source { ... }, provenance
               ('authored' | 'open_licensed' | 'llm_generated' | 'personal_only'),
               contentHash, createdAt, retiredAt?

QuestionSet    id, passageId, questionIds[], measure   // RC passage group or DI set

Choice         id ('A'..'F'), html

Answer (discriminated by question type)
  single          { correct: 'C' }
  multi           { correct: ['A','D'], exactCount?: 2 }
  qc              { correct: 'A' | 'B' | 'C' | 'D' }
  numeric         { value: number, tolerance?: number, unit?: string }
  numeric_frac    { numerator: number, denominator: number, acceptEquivalent: true }
  text_completion { blanks: [['B'],['C'],['A']] }        // per-blank, all required
  sentence_equiv  { correct: ['B','E'] }                 // exactly 2
  select_in_passage { sentenceIndex: number }
  essay           { rubricId: 'awa_issue_v1' }           // no machine key
```

Delivery and attempt entities.

```
ScaleTable     id, measure, version, rows[{ rawCorrect, difficultyTier, scaled }],
               label: 'UNOFFICIAL ESTIMATE', notes

TestForm       id, name, mode ('adaptive' | 'fixed'),
               awaPromptId,
               verbal  { section1: questionIds[12], section2ByTier: { easy, medium, hard } },
               quant   { section1: questionIds[12], section2ByTier: { ... } },
               sectionOrder? // null means randomize at runtime

Attempt        id, formId, startedAt, finishedAt?, sectionOrder[],
               status ('in_progress' | 'submitted' | 'abandoned'), settings snapshot

SectionAttempt attemptId, sectionKey ('awa' | 'v1' | 'v2' | 'q1' | 'q2'),
               deliveredQuestionIds[], difficultyTier,
               deadlineAt (epoch ms), startedAt, submittedAt,
               submitReason ('manual' | 'expired'), elapsedMsAudited

Response       sectionAttemptId, questionId, value (shape per type), marked: boolean,
               firstSeenAt, lastChangedAt, visitCount, msOnQuestion, isCorrect

EssayResponse  sectionAttemptId, promptId, text, wordCount, keystrokeCount,
               selfScore?, llmFeedback?

ScoreReport    attemptId, verbal { raw, outOf: 27, tier, scaledEstimate },
               quant  { raw, outOf: 27, tier, scaledEstimate },
               awa { selfScore?, notes }, byType[], byContentArea[],
               timing { msPerQuestion, flaggedRushed[], flaggedStalled[] },
               scaleTableVersion
```

Two rules the model enforces:
- **No partial credit.** Multi-select, Text Completion, and Sentence Equivalence are scored all-or-nothing, matching ETS.
- **The deadline, not the countdown, is authoritative.** `deadlineAt` is an absolute timestamp written to IndexedDB when the section starts. The visible countdown is derived from `Date.now()` on each tick, cross-checked against `performance.now()` for drift. Reloading, closing the laptop, or killing the tab cannot buy extra time; on reopening a section whose deadline has passed, it is auto-submitted with `submitReason: 'expired'`.

### 3.3 Adaptive logic

Explicit, configurable, and documented as an approximation, since ETS does not publish its routing rule:

1. Section 1 of a measure always uses the `medium` pool.
2. Raw correct on section 1 maps to the section-2 tier by thresholds held in config (initial proposal: 0–5 correct gives `easy`, 6–9 gives `medium`, 10–12 gives `hard`, out of 12).
3. The delivered tier is recorded on the `SectionAttempt`, and the scaled-score estimate is read from the row for `(rawCorrect, difficultyTier)`, so a hard-section 20/27 outscores an easy-section 20/27.
4. `mode: 'fixed'` skips routing entirely, for drilling a known form.

### 3.4 UI flow

```
Home
 ├─ Start a mock test      → form picker (random / specific) → pre-test screen
 ├─ Practice by section    → single untimed or timed section
 ├─ Question bank          → browse, import, validate, author, retire
 └─ History                → past score reports, trend over time

Mock test runner (full-screen, chrome hidden):
 Pre-test  → test directions, confirm timing, confirm no interruptions
 AWA       → prompt, plain-text editor, word count, 30:00 countdown
 Transition → "Section 2 of 5 — Verbal Reasoning — 12 questions, 18 minutes"
              untimed; explicit "Begin section" click starts the clock
 Section   → header: section label, question N of M, countdown (hideable)
             body:   passage pane (split, independently scrollable) | question pane
             footer: Back | Next | Mark | Review | Calculator (quant only) |
                     Exit Section
 Review    → table of every question: answered / not answered / marked;
             click to jump; "Return to question" or "Submit section"
 ... repeat for the four V/Q sections ...
 Submit    → score report
```

Score report screen:
- Three headline numbers: Verbal estimate, Quant estimate, AWA (self-scored or blank), each with an "estimate, not an ETS score" note.
- Raw correct per measure and per section, with the difficulty tier delivered.
- Accuracy by question type and by content area, as bars.
- Time per question, with questions flagged as rushed (answered fast and wrong) or stalled (long and wrong).
- Full answer review: your answer, the correct answer, and the explanation, with a link to the source and license of each item.
- Trend line across attempts.

Accessibility and fidelity details worth building in from the start: full keyboard navigation, visible focus rings, a hideable timer that still warns at 5 minutes and 1 minute, and an `aria-live` region for section transitions.

---

## 4. Where questions can legitimately come from

### 4.1 Your own question bank — best option

Items you write yourself. No licensing question at all; you own them. The slow part is calibration, so the schema carries `difficulty` as an editable field and the app records live per-item accuracy so difficulty can be re-tagged from your own data over time.

### 4.2 ETS free materials — usable to study from, not to copy into this app

POWERPREP Online (two free full-length tests), the POWERPREP Test Preview Tool, the free accessible-format PDF practice tests, and the free sample questions on the ETS site are all genuinely free to use. They are also fully copyrighted by ETS. Free to access does not mean free to reproduce: copying those questions into this app's database is reproduction, even for private use, and is exactly what you said not to do.

The design therefore treats ETS content as **link-out only**. The Home screen will carry links to POWERPREP and the ETS sample questions so those tests get taken in ETS's own tools. The importer will refuse any item whose `source.name` matches a known ETS-content pattern unless it is explicitly marked `provenance: 'personal_only'`, and items so marked are excluded from every export, share, and backup bundle. If you ever want ETS content inside the app for real, the route is a written licensing request to ETS, not a workaround.

What *is* safe to use from ETS: the published format facts in section 1 (facts are not copyrightable), the public Analytical Writing score-level descriptions as a self-scoring rubric, and the official pool of Issue topics is worth checking — ETS has historically published its Issue task pool publicly for test-taker use, but its terms should be read before any prompt is stored in the bank rather than linked.

### 4.3 Open-licensed sources — the practical bulk

**This section was revised on 2026-12-26 after validating every source against its own licence page. Four of the original recommendations were wrong.** The full audit, with verdicts and verification dates, is in `content/sources/SOURCES.md`; the machine-readable version the importer reads is `content/sources/sources.json`.

Corrections worth stating plainly:

- **arXiv is out.** The overwhelming majority of arXiv e-prints carry the arXiv perpetual non-exclusive licence, which grants arXiv the right to distribute and grants you nothing. Only a CC-licensed minority is reusable, and the licence must be read per paper and per version. Europe PMC replaces it: the same kind of prose, with `LICENSE:"cc by"` as a query filter.
- **OpenStax is demoted to reference only.** Its maths titles are no longer CC BY. The live preface of Prealgebra 2e, read 2026-12-26, states CC BY-NC-SA 4.0 with a copyright line dated 2026-06-29. NonCommercial plus ShareAlike would contaminate the bank. Read it for syllabus coverage; copy nothing.
- **GCIDE is out.** Webster's 1913 is public domain, but GCIDE — the usable machine-readable edition — is distributed under the GNU GPL. Pulling GPL data into an application raises a copyleft question that Open English WordNet (CC BY 4.0) makes unnecessary.
- **PMC's own bulk service is a fallback, not the path.** The legacy `oa.fcgi` endpoint now returns HTML, and NCBI has announced major changes to its article distribution services in 2026. Europe PMC's REST API is stable and has the licence filter built in.
- **Project Gutenberg: use the mirrors.** PG's robot policy blocks automated access to the main site and says bulk users should use a mirror. The catalog file is published for exactly this purpose and is public domain. Book text comes from `aleph.gutenberg.org`, slowly. The PG licence explicitly permits stripping the licence and all PG references, which frees the underlying public-domain text; the live constraint is the trademark, not copyright.

Validated and in use:

| Role | Source | Licence | Verdict |
|---|---|---|---|
| Science passages | Europe PMC, filtered to CC BY / CC0 | per article, filtered | **USE** |
| Humanities passages | Wikisource (public-domain works) | PD original, CC BY-SA transcription | **USE** |
| Humanities passages | Project Gutenberg via mirror | PD in US; strip PG trademark | **USE** |
| Vocabulary | Open English WordNet | CC BY 4.0 | **USE** |
| Vocabulary | Princeton WordNet 3.0 | permissive, OSI-approved | **USE** |
| Quant problem ideas | Illustrative Mathematics K-12 (2019-21 ed.) | CC BY 4.0 | **USE** |
| Quant problem ideas | Open Up Resources | CC BY 4.0 | **USE** |
| Quant problem ideas | CK-12, Khan Academy | CC BY-NC / CC BY-NC-SA | **USE, non-commercial only** |
| DI stimuli | World Bank Open Data | CC BY 4.0 + no-endorsement term | **USE** |
| DI stimuli | Our World in Data | CC BY for own work; pass-through otherwise | **USE with care** |
| DI stimuli | US federal data | public domain by statute | **USE** |

Two edition traps found: Illustrative Mathematics K-12 (2019-2021) is CC BY 4.0, but IM v.360 (2024) is CC BY-NC 4.0 — same project, different edition, different rights. And Our World in Data's own work is CC BY while most of its series are WHO, UN or World Bank pass-through that keep the original provider's terms, so a chart of World Bank data carries World Bank terms.

One thing that gets simpler than the original plan expected: for Data Interpretation you need the *numbers*, not anyone's prose or chart image. Facts and figures are not copyrightable; these licences bite on compilations and presentations. Pulling an indicator series and rendering your own chart is clean, and lets difficulty be tuned.

One thing that gets harder: collecting passages is cheap, but **every passage still needs its questions written by hand.** That is the real bottleneck in the verbal half, and no licence change fixes it.

### 4.4 LLM-generated items

Usable and fast for bulk, with two caveats worth encoding: generated items are stored with `provenance: 'llm_generated'` so they can be filtered out of any "realistic mock" form, and every generated item needs a human check for a single defensible answer before it enters a scored form. Quantitative Comparison and Sentence Equivalence are the two types where generators most often produce more than one defensible answer.

### 4.5 License enforcement in the app

Every question and passage carries `source { name, url, license, attribution, retrievedAt }`. These are required fields, not optional. The app will:
- refuse an import where `license` is missing or unrecognized;
- show the license on each item in the bank browser and in the answer review;
- generate an `ATTRIBUTIONS.md` whenever a bank is exported;
- block export of anything marked `personal_only` or `all-rights-reserved`;
- warn on export when the bank mixes CC BY-SA or NC content with anything intended for public release.

---

## 5. Storage and import

Storage at rest: one JSON (or JSONL) file per bank in `content/banks/`, checked into version control so items are diffable and reviewable. IndexedDB is a cache populated from those files on first load, plus the store for attempts and reports.

Import pipeline:

```
content/banks/*.jsonl
   → npm run import -- content/banks/my-verbal.jsonl
   → Zod validation (shape, per-type answer shape, required licence fields)
   → content hash per item, dedupe against existing bank
   → answer sanity checks (QC has exactly 4 choices; SE has 6 choices and 2 keys;
     TC blank count matches choice groups; numeric answers parse)
   → report: N imported, N duplicates skipped, N rejected with reasons
   → write to content/banks/index.json; client loads it into IndexedDB
```

Supported inputs: JSONL (canonical), a single JSON array, and a CSV converter for simple single-answer types so items can be drafted in a spreadsheet. A browser-side importer on the Question Bank screen runs the same Zod schema, so a bank can be dropped in without a terminal.

Forms are separate from items: `content/forms/*.json` references question ids, so the same bank can back many mock forms and a form can be rebuilt without touching content.

---

## 6. Build order proposed

1. Schema, validator, and importer, with a 30-item seed bank written by hand across all nine question types.
2. Section runner: timer, navigation, mark/review, review screen, auto-submit. One section type only.
3. All nine question-type renderers, plus the calculator.
4. Full five-section orchestration, section ordering, transitions, AWA editor.
5. Scoring, the configurable scale table, and the score report.
6. Adaptive routing and history/trend.
7. Bank authoring UI and the LLM-assisted generation helper.

---

## 7. Open questions for you

1. **Scaled scores**: report an estimate from a configurable table, or show raw correct and percent only? The estimate is motivating but it is a fabrication, and a bad table will mislead you about readiness.
2. **Essay feedback**: self-score against the ETS rubric only, or wire in an LLM for rubric-aligned feedback?
3. **Where the bank starts**: do you already have questions written or collected, and if so in what shape? That decides whether the CSV path matters.
4. **Experimental section**: simulate the unscored section for fatigue realism, or keep the clean five?
5. **Devices**: one machine, or should the v2 sync service be designed in now?
