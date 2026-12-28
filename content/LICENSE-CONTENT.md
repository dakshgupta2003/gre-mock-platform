# Licences of the collected content

The code in this repository is MIT (see `../LICENSE`). The text under
`content/` is not: it was gathered from other people's work and keeps the
licence it arrived with. Those licences are listed here, and the per-source
audit with verification dates is in `sources/SOURCES.md`.

## Reading passages

**`content/raw/wikisource/passages.jsonl`** — passages from works whose
original text is in the public domain (Mill, Darwin, Emerson, Veblen, James,
Keynes, Russell, Wollstonecraft). The *transcriptions* come from Wikisource and
are licensed **CC BY-SA 4.0**. Attribution is in
`content/generated/ATTRIBUTIONS.md`. Share-alike applies: an adapted version of
these passages must be released under CC BY-SA 4.0 as well.

**`content/raw/europepmc/passages.jsonl`** — passages from open-access journal
articles retrieved through Europe PMC, each licensed **CC BY 4.0**. The author
list, journal, year and DOI for every passage are recorded in the file itself
and in `content/generated/ATTRIBUTIONS.md`.

## Word data

**`content/generated/lexicon.json`** — derived from
[Open English WordNet](https://en-word.net/), licensed **CC BY 4.0**.

> Open English WordNet is released under a Creative Commons Attribution 4.0
> International Licence by the Open English WordNet project.

## Questions

**`content/banks/*.jsonl`** — the questions, answer keys and explanations were
written for this project and are covered by the MIT licence in `../LICENSE`.
They are not reproduced from any published test or preparation book.

## What is not here

**No ETS material.** ETS publishes no vocabulary list and its test content is
confidential; nothing in this repository is copied from an official GRE test,
an official practice book, or any ETS publication. The app links out to ETS's
own pages where their text is relevant, such as the Analytical Writing score
level descriptions, rather than reproducing it.

## Excluded from the repository

The large fetched corpora are deliberately not committed, and are listed in
`.gitignore`:

- the Open English WordNet release (`content/raw/wordnet/`)
- the Project Gutenberg catalogue (`content/raw/gutenberg/pg_catalog.csv*`)

Both are build inputs that the fetchers in `tools/fetch/` can download again.
