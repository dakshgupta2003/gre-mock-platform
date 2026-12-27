/**
 * Text Completion generator.
 *
 * Choice counts follow ETS: five choices for a one-blank item, three per blank
 * for two- and three-blank items. All blanks must be correct; no partial credit.
 *
 * Uniqueness of the answer is enforced, not hoped for. For each blank:
 *   - the key comes from the field the frame declares;
 *   - no distractor comes from that field;
 *   - no distractor shares a WordNet synset with the key;
 *   - no distractor shares a synset with another distractor for the same blank.
 * So exactly one choice per blank can satisfy the sentence.
 *
 * Usage: node generate-tc.mjs [--count 8] [--blanks 2]
 */
import { makeRng } from '../rng.mjs';
import { TC_FRAMES, framesWithBlanks } from './tc-frames.mjs';
import { FIELDS, OPPOSED, fieldOf, GRE_WORDS } from './gre-wordlist.mjs';
import { loadLexicon, sharesSynset, posMatchesSlot } from './lexicon.mjs';

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const BLANK_LABELS = ['Blank (i)', 'Blank (ii)', 'Blank (iii)'];

function candidatesFor(field, slot, lex) {
  return (FIELDS[field] ?? []).filter((w) => posMatchesSlot(w, slot, lex));
}

function distractorsFor(rng, { field, slot }, key, lex, want) {
  // Prefer the opposed field: a word that reverses the sentence's sense is the
  // distractor a careless reader picks, and it is provably wrong.
  const opposed = OPPOSED[field];
  const preferred = opposed ? (FIELDS[opposed] ?? []) : [];
  const rest = GRE_WORDS.filter((w) => !preferred.includes(w) && fieldOf(w) !== field);

  const pool = [...rng.shuffle(preferred), ...rng.shuffle(rest)]
    .filter((w) => w !== key)
    .filter((w) => fieldOf(w) !== field)                       // same field could also fit
    .filter((w) => posMatchesSlot(w, slot, lex))
    .filter((w) => !sharesSynset(w, key, lex));                 // synonym of the key would also fit

  const chosen = [];
  const fieldCount = {};
  for (const c of pool) {
    if (chosen.some((x) => sharesSynset(x, c, lex))) continue;
    const f = fieldOf(c) ?? '_none';
    if ((fieldCount[f] ?? 0) >= 1) continue;                    // one per field keeps the list spread
    chosen.push(c);
    fieldCount[f] = 1;
    if (chosen.length === want) break;
  }
  return chosen;
}

export function generateTextCompletion({ seed, difficulty = 'medium', blanks } = {}) {
  const lex = loadLexicon();
  const rng = makeRng(`tc:${seed}`);
  const frames = blanks ? framesWithBlanks(blanks) : TC_FRAMES;
  if (!frames.length) throw new Error(`no Text Completion frame with ${blanks} blanks`);

  for (const frame of rng.shuffle(frames)) {
    const n = frame.blanks.length;
    const perBlank = n === 1 ? 5 : 3;

    const built = [];
    let viable = true;
    for (const spec of frame.blanks) {
      const keys = candidatesFor(spec.field, spec.slot, lex);
      if (!keys.length) { viable = false; break; }
      const key = rng.pick(keys);
      const ds = distractorsFor(rng, spec, key, lex, perBlank - 1);
      if (ds.length < perBlank - 1) { viable = false; break; }
      const ordered = rng.shuffle([key, ...ds]);
      built.push({
        field: spec.field,
        key,
        choices: ordered.map((w, i) => ({ id: LETTERS[i], html: w })),
        correct: LETTERS[ordered.indexOf(key)],
        distractors: ds,
      });
    }
    if (!viable) continue;

    let rendered = frame.text;
    built.forEach((_, i) => {
      rendered = rendered.replace(`{${i + 1}}`, `<span class="blank">______</span>`);
    });

    return {
      id: `tc-${seed}`,
      measure: 'verbal',
      type: 'text_completion',
      blankCount: n,
      difficulty: difficulty === 'medium' && n === 3 ? 'hard' : difficulty,
      contentArea: `verbal.text-completion.${n}-blank`,
      stemHtml:
        `<p>For ${n === 1 ? 'the blank' : 'each blank'} select the <strong>one</strong> entry from the corresponding column of choices `
        + `that best completes the text.</p><p>${rendered}</p>`,
      blanks: built.map((b, i) => ({ label: BLANK_LABELS[i], choices: b.choices })),
      choices: [],
      answer: { blanks: built.map((b) => [b.correct]) },
      explanationHtml:
        '<p>'
        + built.map((b, i) =>
            `${n === 1 ? 'The blank' : BLANK_LABELS[i]} needs a word meaning <em>${b.field.replace(/-/g, ' ')}</em>; `
            + `<strong>${b.key}</strong> supplies it.`).join(' ')
        + ` ${n > 1 ? 'Every blank must be correct &mdash; this is scored all-or-nothing, so a single wrong column loses the whole item. ' : ''}`
        + 'The distractors are drawn from other semantic fields, several of them from the opposite sense, '
        + 'which fit the grammar but contradict the clue in the sentence.</p>',
      calculatorAllowed: false,
      provenance: 'authored',
      license: 'frame authored in-repo; vocabulary relations from Open English WordNet (CC BY 4.0)',
      attribution: lex.attribution,
      _derived: { frame: frame.text, blanks: built },
      seed,
    };
  }
  throw new Error(`generateTextCompletion: no viable frame for seed ${seed}`);
}

/** Independent re-proof that each blank has exactly one possible answer. */
export function verifyTextCompletion(item) {
  const lex = loadLexicon();
  const errs = [];
  const n = item.blankCount;
  const perBlank = n === 1 ? 5 : 3;

  if (item.blanks.length !== n) errs.push(`${item.id}: ${item.blanks.length} blank columns, expected ${n}`);
  if (item.answer.blanks.length !== n) errs.push(`${item.id}: ${item.answer.blanks.length} keys, expected ${n}`);

  const placeholders = (item.stemHtml.match(/______/g) ?? []).length;
  if (placeholders !== n) errs.push(`${item.id}: ${placeholders} blanks rendered, expected ${n}`);
  if (/\{\d\}/.test(item.stemHtml)) errs.push(`${item.id}: unsubstituted placeholder left in stem`);

  item._derived.blanks.forEach((b, i) => {
    const col = item.blanks[i];
    if (col.choices.length !== perBlank) errs.push(`${item.id}: blank ${i + 1} has ${col.choices.length} choices, expected ${perBlank}`);
    if (!col.choices.some((c) => c.id === item.answer.blanks[i][0])) errs.push(`${item.id}: blank ${i + 1} key is not among its choices`);

    for (const d of b.distractors) {
      if (sharesSynset(d, b.key, lex)) errs.push(`${item.id}: blank ${i + 1} distractor "${d}" is synonymous with key "${b.key}"`);
      if (fieldOf(d) === b.field) errs.push(`${item.id}: blank ${i + 1} distractor "${d}" is from the key's own field`);
    }
    for (let x = 0; x < b.distractors.length; x++) {
      for (let y = x + 1; y < b.distractors.length; y++) {
        if (sharesSynset(b.distractors[x], b.distractors[y], lex)) {
          errs.push(`${item.id}: blank ${i + 1} distractors "${b.distractors[x]}"/"${b.distractors[y]}" are synonymous`);
        }
      }
    }
  });
  return errs;
}
