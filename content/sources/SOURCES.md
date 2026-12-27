# Validated question-generation resources

Researched and license-checked on 2026-12-25/26. Every claim below was read on the source's own page, not taken from a prep blog or a search snippet. Where a search result disagreed with the live page, the live page wins and the disagreement is recorded.

Verdict key:
- **USE** — license permits what this project does, bulk access works, no restriction worth worrying about.
- **USE (NC)** — usable for your private practice, but non-commercial; cannot go into anything published or sold.
- **USE (SA)** — share-alike; derivative text inherits the licence if you ever publish it.
- **REFERENCE ONLY** — read it for calibration, do not copy content into the bank.
- **AVOID** — licence or terms make it unsafe for this use.

---

## A. Reading Comprehension passages

### A1. Europe PMC — open-access research articles — **USE**
- Licence: per article. Filterable. Query `LICENSE:"cc by"` or `LICENSE:"cc0"` returns only permissively licensed items.
- Access: REST API, no key, no rate-limit problems in testing.
  - Search: `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=...&format=json`
  - Full text: `https://www.ebi.ac.uk/europepmc/webservices/rest/{PMCID}/fullTextXML`
- **Verified working 2026-12-26:** search returned HTTP 200 JSON; `PMC3258128/fullTextXML` returned HTTP 200, 94 KB of real article XML.
- Why it fits: GRE science RC passages are dense academic prose with an argument and a hedge. Journal abstracts and discussion paragraphs are exactly that register. Paragraphs of 120–400 words are the right length.
- Caution: biomedical skew. Good for the science passage; does not cover humanities.

### A2. PubMed Central OA Subset (direct NCBI bulk) — **USE, with care**
- Licence: split into commercial-use-allowed (CC0, CC BY, CC BY-SA, CC BY-ND) and non-commercial groups. Not every OA Subset article carries a CC licence; some have unclear terms.
- **Problem found:** the old `oa.fcgi` OA Web Service endpoint now returns an HTML page, not XML. NCBI has announced major changes to its Article Dataset Distribution Services in 2026. One data.gov metadata record also says systematic bulk retrieval through other automated processes is prohibited, which sits awkwardly against the official bulk packages.
- **Decision:** use Europe PMC (A1) instead. Same underlying corpus, a stable API, and a licence filter built into the query language. Keep PMC as a fallback only.

### A3. Wikisource — **USE (mixed: PD + SA)**
- Licence: site text is CC BY-SA 4.0, but the great majority of what is useful here are transcriptions of public-domain works, which are PD in substance.
- Access: MediaWiki API. **Verified working 2026-12-26** — `action=query&list=random&rnnamespace=0` returned clean JSON.
- Why it fits: public-domain essays, lectures, and older scholarship read like GRE humanities and social-science passages.
- Caution: tag each pull as PD or CC BY-SA. Share-alike propagates to derivative text if you ever publish the bank.

### A4. Project Gutenberg — **USE (text), AVOID (scraping the site)**
- Licence: the underlying texts are public domain in the US. The Project Gutenberg License explicitly allows stripping the licence and all references to Project Gutenberg, which frees the PD text. The constraint is the **trademark**: keep the Project Gutenberg name on a commercial or modified redistribution and royalty obligations attach.
- Access: the site blocks robots. Its own terms say automated access will get your IP blocked and that bulk users should use a mirror or the catalog files. The catalog is public domain.
- **Verified working 2026-12-26:** `https://www.gutenberg.org/cache/epub/feeds/pg_catalog.csv.gz` returned HTTP 200, 5.6 MB.
- **Decision:** pull the catalog, then fetch any actual book text from a mirror (`aleph.gutenberg.org`, `gutenberg.pglaf.org`), slowly, never from `www.gutenberg.org`. Strip the PG header and footer, keep no PG references.

### A5. Standard Ebooks — **USE (feed only)**
- **Verified working 2026-12-26:** the new-releases Atom feed returned HTTP 200, 60 KB, and is explicitly open to everyone.
- Bulk downloads and the other OPDS feeds are a Patrons Circle (paid membership) benefit, so they are not available for free automated use.
- Their texts are PD works with their own typographic corrections. Lower priority than A3/A4 — better typography, no extra question value.

### A6. arXiv — **AVOID as a default, USE only the CC-licensed slice**
- **Important correction:** the overwhelming majority of arXiv e-prints are posted under the **arXiv perpetual non-exclusive licence**, which grants arXiv distribution rights and **does not grant you reuse rights**. Reuse normally means asking the author.
- A minority are CC BY, CC BY-SA, CC BY-NC-SA, CC BY-NC-ND, or CC0. Only the CC BY and CC0 slice is safe here.
- Licence is per version and irrevocable, so it must be read per paper.
- **Decision:** not worth the filtering effort when Europe PMC already gives a clean CC-BY-only query. Dropped from the pipeline.

### A7. Wikipedia — **USE (SA), low priority**
- CC BY-SA 4.0. Easy API. But encyclopedic register is *not* GRE register — GRE passages argue a position; Wikipedia explains a consensus. Useful for background, poor as passage source.

---

## B. Quantitative content

The honest finding here: **external sources matter far less than expected.** Nearly all GRE quant can be produced by parametrized templates written from scratch, where a solver computes the answer. That path has no licence question at all and is the only way to get genuinely new, guaranteed-correct items on every test. The sources below are therefore demoted to calibration references, not content.

### B1. OpenStax — **REFERENCE ONLY** (licence changed)
- **Correction to the earlier design doc.** Search results and Wikipedia both claimed OpenStax maths titles are CC BY 4.0. The live page disagrees. `openstax.org/books/prealgebra-2e/pages/preface`, read 2026-12-26, states the book is licensed **CC BY-NC-SA 4.0**, with a copyright line dated Jun 29, 2026. OpenStax's own help centre now says the library is generally CC BY-NC-SA, with only some titles CC BY.
- Consequence: NonCommercial blocks any paid or commercial release, and ShareAlike forces the same licence onto derivatives. For a private personal tool that is survivable, but it contaminates the bank.
- **Decision:** read for syllabus coverage and difficulty calibration. Do not copy problems into the bank. Check each title's preface individually — the licence is per title and has changed recently.

### B2. Illustrative Mathematics — **USE (one edition only)**
- IM K–12 Math, 2019–2021 edition: **CC BY 4.0**, commercial use permitted, per IM's own terms.
- IM v.360, 2024 edition: **CC BY-NC 4.0** — non-commercial only.
- Trademarks and the IM name need separate written permission in both cases.
- A third-party notice claiming CC BY-NC-SA contradicts IM's own pages; IM's pages win.
- **Decision:** the 2019–2021 edition is genuinely CC BY and usable, but the content is K–12 free-response and needs rewriting into Quantitative Comparison and Numeric Entry shapes anyway. Treat as a problem-idea source.

### B3. Open Up Resources — **USE**
- Generally CC BY 4.0 for curriculum content created by OUR and partners; name, logo, and covers excluded. Independent of IM despite the shared history.

### B4. CK-12 — **USE (NC)** · Khan Academy — **USE (NC)**
- CK-12 is CC BY-NC; Khan Academy exercises are CC BY-NC-SA. Fine for private practice, blocked for anything published.

---

## C. Vocabulary (Text Completion / Sentence Equivalence)

### C1. Open English WordNet — **USE**
- Licence: **CC BY 4.0**. A community fork of Princeton WordNet, released openly.
- **Verified live 2026-12-26:** `https://en-word.net/static/english-wordnet-2024.xml.gz` returned HTTP 301 to a gzip resource.
- Gives senses, synsets, hypernyms, and usage examples — the raw material for Sentence Equivalence pairs, since SE needs two words that produce *equivalent sentence meaning*, which is a synset relation, not a synonym-list relation.

### C2. Princeton WordNet 3.0 — **USE**
- Permissive, OSI-approved licence: use, copy, modify, and redistribute for any purpose at no charge, provided the copyright notice and disclaimer stay on all copies. Princeton retains copyright; the Princeton name may not be used to promote distribution.
- Princeton's own guidance suggests a commercial user have an attorney read the licence. For a personal tool that is moot.

### C3. Wiktionary — **USE (SA)**
- CC BY-SA (dual-licensed with GFDL historically). Machine-readable extracts exist via wiktextract / kaikki.org as newline-delimited JSON.
- **Unresolved:** I could not find an explicit licence statement on kaikki.org's own raw-data page or a clear LICENSE in the wiktextract repo. The upstream Wiktionary content is CC BY-SA regardless, so treat the extract as CC BY-SA and attribute Wiktionary. Verify kaikki's own terms before relying on it.

### C4. GCIDE / Webster's 1913 — **AVOID**
- **Trap found.** Webster's 1913 is public domain, but GCIDE, the usable machine-readable version, is distributed under the **GNU GPL** (v3-or-later per GNU's summary; Debian's copyright file quotes v2-or-later). The GCIDE_XML conversion states it is necessarily GPL too.
- The GPL is a software copyleft licence. Pulling GPL data into an application raises a licensing question that is simply not worth having when Open English WordNet is CC BY.
- **Decision:** if a period dictionary is wanted, source a raw Webster's 1913 scan or transcription directly rather than GCIDE.

---

## D. Data Interpretation stimuli

### D1. World Bank Open Data — **USE, with two extra terms**
- Default licence **CC BY 4.0**, plus: you must not claim or imply World Bank endorsement or use its name, logo, or trademarks in conjunction with the use; and attribution must follow the prescribed format `The World Bank: Dataset name: Data source (if known)`.
- Some datasets carry other licences — check per dataset. The dataset terms page is dated 2018 while the general site terms were amended 2025-07-25, so confirm before any public release.
- API: `https://api.worldbank.org/v2/country/{iso}/indicator/{code}?format=json`.

### D2. Our World in Data — **USE, with pass-through caveat**
- OWID's own visualisations, data, and code are CC BY. **But** third-party series it republishes keep the original provider's terms — and most of its data comes from the WHO, UN, and World Bank.
- Practical rule: a chart showing World Bank data carries World Bank terms, not OWID's. Attribute both.
- Chart/data API documented as CC BY 4.0. The old `owid/data-api` GitHub repo is archived; current docs are at docs.owid.io.

### D3. US federal government data — **USE**
- Census, BLS, NOAA, USGS: public domain by statute. No attribution obligation, though citing is good practice.

**Note on all of D:** for Data Interpretation you need the *numbers*, not anyone's prose or chart image. Numbers and facts are not copyrightable; the licences above bite on compilations and presentations. Pulling an indicator series and rendering your own chart is the clean path, and also lets difficulty be tuned.

---

## E. ETS material

- **ETS content: link out, never import.** POWERPREP, the free accessible-format PDF practice tests, and the on-site sample questions are free to *use* and fully copyrighted. Copying them into this bank is reproduction.
- **The Issue pool is published** at `https://www.ets.org/pdfs/gre/issue-pool.pdf`, linked from the Analytical Writing preparation page, for test-takers to practise on. Third-party counts of its size disagree (130, 152, 159) because they count different things, and ETS notes wording on the real test may vary slightly from the published pool.
- **Decision:** do not store the pool text in the bank. The app links to the PDF, and generates its own Issue prompts in the same *structure* (a contestable general claim plus one of the standard instruction variants). A prompt's structure is not copyrightable; its wording is.
- **Safe to use from ETS:** the format facts (section counts, timings, question types, score scales) — facts are not copyrightable — and the public Analytical Writing score-level descriptions as a self-scoring rubric.

---

## F. Environment note

Six endpoints returned `curl: (43)` from this machine's sandboxed shell — Wikipedia, World Bank, OWID, DOAJ, api.github.com, and gutendex.com. That is the sandbox's domain allowlist refusing the connection, not the services being down; Europe PMC, Wikisource, the Gutenberg catalog, Standard Ebooks, and en-word.net all answered normally from the same shell. The fetch scripts must therefore treat a connection refusal as "host not allowed here" and say so, rather than reporting the source as dead. `gutendex.com` additionally returned empty on an earlier attempt, so it is unverified either way and the Gutenberg catalog CSV is used instead of relying on it.

---

## G. What actually generates a fresh test

Ranked by how much of a new mock each can supply without repeating:

1. **Quant templates (written by me, no external licence).** Infinite, guaranteed-correct, covers most of the 27 quant questions. The highest-value thing to build.
2. **Open English WordNet (CC BY 4.0).** Drives Sentence Equivalence and Text Completion generation from synset relations. Large enough to not repeat.
3. **Europe PMC CC-BY corpus.** Effectively unlimited science passages; questions still written per passage.
4. **Wikisource / Gutenberg PD prose.** Humanities and social-science passages. Large, but each passage needs hand-written questions, so this is the real bottleneck.
5. **World Bank / OWID / federal data.** Unlimited DI stimuli, charts rendered locally.
6. **LLM top-up.** Fills verbal gaps; every item needs a human single-answer check before it enters a scored section.
