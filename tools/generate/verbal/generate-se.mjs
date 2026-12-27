/**
 * Sentence Equivalence generator.
 *
 * An SE item gives one sentence with a blank, six choices, and asks for the two
 * that produce sentences alike in meaning. Scored all-or-nothing.
 *
 * Correctness here rests on three facts that are *checked*, not assumed:
 *   1. The two keys share a WordNet synset, so they really are interchangeable.
 *   2. No distractor shares a synset with either key, so no distractor is a
 *      third correct answer.
 *   3. No two distractors share a synset with each other, so there is no second
 *      valid pair hiding in the choice list.
 *
 * Fact 3 is the one that LLM-generated Sentence Equivalence items get wrong
 * most often, and it is the reason this generator exists.
 *
 * Usage: node generate-se.mjs [--count 20] [--seed abc]
 */
import { makeRng } from '../rng.mjs';
import { SE_PAIRS } from './se-pairs.mjs';
import { framesFor } from './se-frames.mjs';
import { GRE_WORDS, FIELDS, OPPOSED, fieldOf } from './gre-wordlist.mjs';
import { loadLexicon, sharesSynset, posMatchesSlot, definitionOf } from './lexicon.mjs';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * Choose four distractors that cannot combine into a second correct pair.
 * Candidates are drawn first from the opposed semantic field, because a word of
 * the opposite sense is the distractor a careless reader actually falls for.
 */
function chooseDistractors(rng, pair, lex) {
  const keys = pair.words;
  const opposedField = OPPOSED[pair.field];
  const preferred = opposedField ? (FIELDS[opposedField] ?? []) : [];
  const others = GRE_WORDS.filter((w) => !preferred.includes(w));

  const candidates = [...rng.shuffle(preferred), ...rng.shuffle(others)]
    .filter((w) => !keys.includes(w))
    .filter((w) => posMatchesSlot(w, pair.slot, lex))
    .filter((w) => !keys.some((k) => sharesSynset(w, k, lex)));

  const chosen = [];
  const fieldCount = {};
  for (const c of candidates) {
    if (chosen.some((x) => sharesSynset(x, c, lex))) continue;  // would form a second pair

    // Cap how many distractors may come from any one semantic field. An earlier
    // version exempted the opposed field, and produced choice lists like
    // "covert / clandestine / furtive" - three near-synonyms that a reader can
    // reasonably read as a second matching pair even though WordNet does not
    // put them in one synset.
    const f = fieldOf(c) ?? '_none';
    if ((fieldCount[f] ?? 0) >= 2) continue;

    chosen.push(c);
    fieldCount[f] = (fieldCount[f] ?? 0) + 1;
    if (chosen.length === 4) break;
  }

  // Require the four to span at least three fields, so the list never reads as
  // two clusters of near-synonyms.
  const spread = new Set(chosen.map((w) => fieldOf(w) ?? '_none')).size;
  return spread >= 3 ? chosen : [];
}

export function generateSentenceEquivalence({ seed, difficulty = 'medium' } = {}) {
  const lex = loadLexicon();
  const rng = makeRng(`se:${seed}`);

  // Try pairs until one yields a full, safe choice list.
  for (const pair of rng.shuffle(SE_PAIRS)) {
    const frames = framesFor(pair.field, pair.slot);
    if (!frames.length) continue;

    const frame = rng.pick(frames);
    const keyWords = rng.shuffle(pair.words).slice(0, 2);
    const distractors = chooseDistractors(rng, pair, lex);
    if (distractors.length < 4) continue;

    const ordered = rng.shuffle([...keyWords, ...distractors]);
    const choices = ordered.map((w, i) => ({ id: LETTERS[i], html: w }));
    const correct = keyWords.map((w) => LETTERS[ordered.indexOf(w)]).sort();

    return {
      id: `se-${seed}`,
      measure: 'verbal',
      type: 'sentence_equivalence',
      difficulty,
      contentArea: `verbal.sentence-equivalence.${pair.field}`,
      stemHtml:
        '<p>Select the <strong>two</strong> answer choices that, when used to complete the sentence, '
        + 'fit the meaning of the sentence as a whole and produce completed sentences that are alike in meaning.</p>'
        + `<p>${frame.text.replace('___', '<span class="blank">______</span>')}</p>`,
      choices,
      answer: { correct },
      explanationHtml:
        `<p><strong>${keyWords.join('</strong> and <strong>')}</strong> both mean &ldquo;${definitionOf(pair.synset, lex)}&rdquo;, `
        + `so either produces the same sentence. `
        + (OPPOSED[pair.field]
          ? `The distractors are drawn largely from the opposite sense (${OPPOSED[pair.field]}), which fits the grammar of the sentence but reverses its meaning. `
          : '')
        + `Remember that both correct choices are required: there is no partial credit, and a word that merely fits the blank is not enough &mdash; it must produce a sentence <em>alike in meaning</em> to the other key.</p>`,
      calculatorAllowed: false,
      provenance: 'authored',
      license: 'frame authored in-repo; vocabulary relations from Open English WordNet (CC BY 4.0)',
      attribution: lex.attribution,
      _derived: { synset: pair.synset, keyWords, distractors, field: pair.field, slot: pair.slot, frame: frame.text },
      seed,
    };
  }
  throw new Error(`generateSentenceEquivalence: no viable pair for seed ${seed}`);
}

/** Independent re-proof of the three safety facts, from the lexicon. */
export function verifySentenceEquivalence(item) {
  const lex = loadLexicon();
  const errs = [];
  const { keyWords, distractors } = item._derived;

  if (!sharesSynset(keyWords[0], keyWords[1], lex)) {
    errs.push(`${item.id}: keys ${keyWords.join('/')} do not share a synset`);
  }
  for (const d of distractors) {
    for (const k of keyWords) {
      if (sharesSynset(d, k, lex)) errs.push(`${item.id}: distractor "${d}" is synonymous with key "${k}"`);
    }
  }
  for (let i = 0; i < distractors.length; i++) {
    for (let j = i + 1; j < distractors.length; j++) {
      if (sharesSynset(distractors[i], distractors[j], lex)) {
        errs.push(`${item.id}: distractors "${distractors[i]}" and "${distractors[j]}" form a second valid pair`);
      }
    }
  }
  // Distractors must span at least three semantic fields. This is stricter than
  // ETS, which does sometimes include a synonymous pair that is wrong for the
  // sentence. Here the answer is made unique by construction rather than by a
  // judgement about sentence fit, which a generated bank cannot make reliably.
  const fields = new Set(distractors.map((d) => fieldOf(d) ?? '_none'));
  if (fields.size < 3) errs.push(`${item.id}: distractors span only ${fields.size} field(s): ${distractors.join(', ')}`);

  if (item.choices.length !== 6) errs.push(`${item.id}: ${item.choices.length} choices, expected 6`);
  if (item.answer.correct.length !== 2) errs.push(`${item.id}: ${item.answer.correct.length} keys, expected 2`);
  if (!item.stemHtml.includes('______')) errs.push(`${item.id}: stem has no blank`);
  return errs;
}

// Windows paths do not round-trip through a hand-built file:// string, so
// compare against pathToFileURL instead.
