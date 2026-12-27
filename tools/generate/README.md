# Quant template engine

Generates Quantitative Reasoning questions. This is the only part of the bank
that produces **finished, guaranteed-correct questions**, with no external
source and no licence question: the items are authored here and every answer key
is computed by the same code that builds the stem.

## Run it

```
node verify-templates.mjs --per-template 250 --sections 60
node generate-quant-section.mjs --seed mytest-001 --both --tier medium
```

Sections are written to `content/generated/`.

## Why the keys cannot be wrong

A template never states its answer. It supplies the numbers, and `item.mjs`
derives the key:

- **Quantitative Comparison** — `qc()` is given the two quantities as numbers
  and computes A, B or C by comparing them.
- **Indeterminate comparisons** — `qcIndeterminate()` requires two *witnesses*:
  concrete assignments allowed by the constraints that produce opposite
  orderings. If both witnesses give the same ordering, the template throws. D is
  therefore proved, never asserted.
- **Numeric Entry** — the value comes from the same expression that generated
  the stem.
- **Multiple choice** — the key is located by identity after shuffling, so it
  travels with its value.

`validate.mjs` then re-checks every item independently, and `recheckQc()`
recomputes each comparison key from the stored quantities, so a sign error in a
builder cannot pass silently.

## Coverage

38 templates: 11 arithmetic, 10 algebra, 9 geometry, 8 data analysis. All four
ETS question types, plus one generated Data Interpretation set per section
(table rendered locally from generated numbers, so no third-party chart is
reproduced).

Verified at 250 instances per template: **9,750 items generated, 60 of 60
sections assembled, zero validation failures.**

## What verification caught

Worth recording, because each was a wrong-answer or unusable-item defect that
would have reached a mock test:

1. **`data.probability-simple` printed duplicate choices.** Choices were stored
   as floats and re-rendered as fractions through a lossy round-trip, so two
   distinct values could display identically. Now carries exact reduced
   fractions as strings.
2. **`arith.percent-change` threw on colliding distractors.** Distractors are
   built from specific wrong methods, and for some numbers two methods agree.
   `padDistractors()` now dedupes and tops up instead of discarding the seed.
3. **The Data Interpretation set could collapse to one choice** when two
   consecutive years held equal values, making the percent change 0 and every
   distractor equal to the key. Now regenerates.
4. **Answer keys were skewed.** `data.mean-vs-median` always answered A, because
   the outlier was always large and positive. `data.standard-deviation-compare`
   always answered B. `geo.qc-area-vs-perimeter` answered A in 8 of 11 cases.
   All three now randomise direction or swap the quantities.
5. **D was 38% of all comparison keys**, because three templates are
   always-indeterminate by design. They are tagged `alwaysD` and the section
   assembler allows at most one per section.

The validator also had a bug of its own: it required a non-empty stem, which
rejected every Quantitative Comparison item, since those are often just two
quantities with no stem.

## Current key distribution

Measured across 400 generated sections (5,400 questions):

| | |
|---|---|
| Type mix | MC single 41%, QC 28%, numeric entry 22%, MC multi 9% |
| QC keys | A 30%, B 31%, C 15%, D 24% |

C is still under-represented at 15%; on the real test the four are closer to
even. Raising it means adding deliberate-equality branches to more comparison
templates.

## Known limits

- **The type mix is an approximation.** ETS publishes section length and the
  four question types, but not the per-section mix. The proportions in
  `TARGET_MIX` (`section.mjs`) are inferred from the published question-type
  descriptions and the shape of released material. They are in one place so they
  can be corrected if better information appears.
- **Difficulty tags are authored guesses.** `TIER_WEIGHTS` mixes difficulties
  per tier rather than using one exclusively, but the per-template `difficulty`
  value is my judgement, not calibration. The app should re-tag these from live
  accuracy data once there are attempts to learn from.
- **No figures.** Geometry items are stated in words and numbers. Real GRE
  geometry sometimes shows a diagram marked "not drawn to scale"; rendering
  those is a separate piece of work.
- **38 templates is not unlimited variety.** The *numbers* are fresh every run,
  so no two tests are identical, but a heavy user will start recognising
  structures. More templates is the only fix.
