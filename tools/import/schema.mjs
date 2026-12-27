/**
 * Bank schema and validation.
 *
 * Hand-rolled rather than Zod, to keep the content tooling dependency-free; the
 * app can reuse these predicates or wrap them in Zod later. The rules encode
 * what ETS actually requires of each question type, including the all-or-nothing
 * scoring that governs multi-select, Text Completion and Sentence Equivalence.
 */

export const QUESTION_TYPES = new Set([
  'reading_comprehension',
  'text_completion',
  'sentence_equivalence',
  'quantitative_comparison',
  'multiple_choice_single',
  'multiple_choice_multi',
  'numeric_entry',
  'essay',
]);

export const RC_SUBTYPES = new Set(['single', 'multi', 'select_in_passage']);

/**
 * Split a passage into sentences the same way everywhere.
 *
 * select-in-passage answers are stored as an index, and an index is meaningless
 * unless the split that produced it is reproducible. Every consumer must use
 * this function; the importer additionally checks the stored sentence text
 * against the sentence the index lands on, so a drift in this function is
 * caught rather than silently shifting answers.
 */
export function splitSentences(text) {
  return String(text)
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-Z"\u201c(])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const REQUIRED_LICENCE_FIELDS = ['license'];

export function validateQuestion(q, { passages = new Map() } = {}) {
  const errs = [];
  const E = (m) => errs.push(`${q.id ?? '(no id)'}: ${m}`);

  if (!q.id) E('missing id');
  if (!['verbal', 'quant', 'awa'].includes(q.measure)) E(`bad measure "${q.measure}"`);
  if (!QUESTION_TYPES.has(q.type)) E(`unknown type "${q.type}"`);
  if (!q.contentArea) E('missing contentArea');
  if (!['easy', 'medium', 'hard'].includes(q.difficulty)) E(`bad difficulty "${q.difficulty}"`);
  if (!q.explanationHtml?.trim()) E('missing explanation');
  for (const f of REQUIRED_LICENCE_FIELDS) {
    if (!q[f] && !q.source?.[f]) E(`missing licence field "${f}"`);
  }
  if (/\$\{|\bundefined\b|\[object Object\]/.test(`${q.stemHtml ?? ''}${q.explanationHtml ?? ''}`)) {
    E('rendered text contains a placeholder or undefined');
  }

  const ids = (q.choices ?? []).map((c) => c.id);
  const dupChoiceIds = ids.length !== new Set(ids).size;
  if (dupChoiceIds) E('duplicate choice ids');
  const htmls = (q.choices ?? []).map((c) => String(c.html).trim());
  if (htmls.length && htmls.length !== new Set(htmls).size) E('duplicate rendered choices');
  if (htmls.some((h) => !h)) E('blank choice');

  switch (q.type) {
    case 'reading_comprehension': {
      if (!RC_SUBTYPES.has(q.subtype)) E(`bad RC subtype "${q.subtype}"`);
      if (!q.passageId) E('RC item has no passageId');
      const passage = passages.get(q.passageId);
      if (q.passageId && !passage) E(`passage "${q.passageId}" not found`);

      if (q.subtype === 'single') {
        if (!q.stemHtml?.trim()) E('empty stem');
        if ((q.choices?.length ?? 0) < 4) E(`${q.choices?.length ?? 0} choices, expected 5 for RC`);
        if (!ids.includes(q.answer?.correct)) E(`key "${q.answer?.correct}" is not a choice id`);
      } else if (q.subtype === 'multi') {
        if (!Array.isArray(q.answer?.correct) || !q.answer.correct.length) E('multi-select with no key');
        else {
          if (q.answer.correct.length === ids.length) E('every choice marked correct');
          if (q.answer.correct.some((c) => !ids.includes(c))) E('a key is not a choice id');
        }
      } else if (q.subtype === 'select_in_passage') {
        if (q.choices?.length) E('select-in-passage must have no choices');
        const idx = q.answer?.sentenceIndex;
        if (!Number.isInteger(idx) || idx < 0) E(`bad sentenceIndex ${idx}`);
        else if (passage) {
          const sents = splitSentences(passage.text);
          if (idx >= sents.length) E(`sentenceIndex ${idx} out of range (passage has ${sents.length} sentences)`);
          else if (q.answer.sentenceText) {
            // The decisive check: index and stored text must agree.
            const got = sents[idx].replace(/\s+/g, ' ').trim();
            const want = q.answer.sentenceText.replace(/\s+/g, ' ').trim();
            if (got !== want) E(`sentenceIndex ${idx} points at "${got.slice(0, 60)}..." but answer records "${want.slice(0, 60)}..."`);
          } else E('select-in-passage answer has no sentenceText to cross-check the index against');
        }
      }
      break;
    }

    case 'text_completion': {
      const n = q.blankCount;
      if (![1, 2, 3].includes(n)) E(`blankCount ${n}, expected 1, 2 or 3`);
      const per = n === 1 ? 5 : 3;
      if (q.blanks?.length !== n) E(`${q.blanks?.length} blank columns, expected ${n}`);
      if (q.answer?.blanks?.length !== n) E(`${q.answer?.blanks?.length} answer columns, expected ${n}`);
      (q.blanks ?? []).forEach((b, i) => {
        if (b.choices?.length !== per) E(`blank ${i + 1} has ${b.choices?.length} choices, expected ${per}`);
        const k = q.answer?.blanks?.[i]?.[0];
        if (!b.choices?.some((c) => c.id === k)) E(`blank ${i + 1} key "${k}" is not among its choices`);
      });
      const rendered = (q.stemHtml.match(/______/g) ?? []).length;
      if (rendered !== n) E(`${rendered} blanks rendered in stem, expected ${n}`);
      break;
    }

    case 'sentence_equivalence': {
      if (q.choices?.length !== 6) E(`${q.choices?.length} choices, expected 6`);
      if (!Array.isArray(q.answer?.correct) || q.answer.correct.length !== 2) {
        E(`${q.answer?.correct?.length} keys, expected exactly 2`);
      } else if (q.answer.correct.some((c) => !ids.includes(c))) E('a key is not a choice id');
      if (!(q.stemHtml ?? '').includes('______')) E('stem has no blank');
      break;
    }

    case 'quantitative_comparison': {
      if (!q.quantityA || !q.quantityB) E('missing a quantity');
      if (q.choices?.length !== 4) E(`${q.choices?.length} choices, expected 4`);
      if (!['A', 'B', 'C', 'D'].includes(q.answer?.correct)) E(`key "${q.answer?.correct}" not in A-D`);
      break;
    }

    case 'multiple_choice_single':
      if (!ids.includes(q.answer?.correct)) E(`key "${q.answer?.correct}" is not a choice id`);
      break;

    case 'multiple_choice_multi':
      if (!Array.isArray(q.answer?.correct) || !q.answer.correct.length) E('no key');
      else if (q.answer.correct.some((c) => !ids.includes(c))) E('a key is not a choice id');
      break;

    case 'numeric_entry':
      if (q.choices?.length) E('numeric entry must have no choices');
      if (!Number.isFinite(q.answer?.value)) E(`non-finite answer ${q.answer?.value}`);
      break;

    case 'essay':
      if (!q.promptHtml?.trim()) E('essay has no prompt');
      break;
  }

  return errs;
}

export function validatePassage(p) {
  const errs = [];
  const E = (m) => errs.push(`${p.id ?? '(no id)'}: ${m}`);
  if (!p.id) E('missing id');
  if (!p.text?.trim()) E('empty text');
  if (!p.source?.license) E('missing source.license');
  if (!p.source?.url && !p.source?.work) E('missing source url or work');
  const w = (p.text?.match(/\S+/g) ?? []).length;
  if (w < 80 || w > 600) E(`${w} words is outside the 80-600 range a GRE passage occupies`);
  return errs;
}

/** Content hash for dedupe, stable across key order. */
export function contentHash(q) {
  const basis = JSON.stringify([q.type, q.stemHtml ?? '', (q.choices ?? []).map((c) => c.html), q.answer]);
  let h = 2166136261 >>> 0;
  for (let i = 0; i < basis.length; i++) { h ^= basis.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16);
}
