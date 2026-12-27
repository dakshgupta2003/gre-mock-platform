import type { Answer, Question, Response } from '../types';

/**
 * Grade one response.
 *
 * All-or-nothing throughout, matching ETS: a multi-select, a Sentence
 * Equivalence pair and every blank of a Text Completion must all be right.
 * There is no partial credit anywhere on the GRE.
 */
export function isCorrect(q: Question, r: Response | undefined): boolean {
  if (!r) return false;
  const a = q.answer as Answer;

  if ('value' in a && r.kind === 'numeric') {
    const typed = parseNumeric(r.text);
    if (typed === null) return false;
    const tol = a.tolerance ?? 0;
    return Math.abs(typed - a.value) <= (tol || 1e-9);
  }

  if ('sentenceIndex' in a && r.kind === 'sentence') {
    return r.sentenceIndex === a.sentenceIndex;
  }

  if ('blanks' in a && r.kind === 'blanks') {
    if (r.perBlank.length !== a.blanks.length) return false;
    return a.blanks.every((keys, i) => r.perBlank[i] !== null && keys.includes(r.perBlank[i]!));
  }

  if ('correct' in a && Array.isArray(a.correct) && r.kind === 'multi') {
    const want = [...a.correct].sort().join(',');
    const got = [...r.choiceIds].sort().join(',');
    return want === got;
  }

  if ('correct' in a && typeof a.correct === 'string' && r.kind === 'single') {
    return r.choiceId === a.correct;
  }

  return false;
}

/** Accepts integers, decimals, and "3/4" fraction entry. */
export function parseNumeric(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const frac = /^(-?\d+)\s*\/\s*(-?\d+)$/.exec(t);
  if (frac) {
    const d = Number(frac[2]);
    return d === 0 ? null : Number(frac[1]) / d;
  }
  if (!/^-?\d*\.?\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

export function isAnswered(r: Response | undefined): boolean {
  if (!r) return false;
  switch (r.kind) {
    case 'single': return r.choiceId !== null;
    case 'multi': return r.choiceIds.length > 0;
    case 'blanks': return r.perBlank.some((x) => x !== null);
    case 'numeric': return r.text.trim() !== '';
    case 'sentence': return r.sentenceIndex !== null;
    case 'essay': return r.text.trim() !== '';
  }
}

export function emptyResponse(q: Question): Response {
  switch (q.type) {
    case 'numeric_entry': return { kind: 'numeric', text: '' };
    case 'text_completion': return { kind: 'blanks', perBlank: Array(q.blankCount ?? 1).fill(null) };
    case 'sentence_equivalence': return { kind: 'multi', choiceIds: [] };
    case 'multiple_choice_multi': return { kind: 'multi', choiceIds: [] };
    case 'essay': return { kind: 'essay', text: '' };
    case 'reading_comprehension':
      if (q.subtype === 'multi') return { kind: 'multi', choiceIds: [] };
      if (q.subtype === 'select_in_passage') return { kind: 'sentence', sentenceIndex: null };
      return { kind: 'single', choiceId: null };
    default: return { kind: 'single', choiceId: null };
  }
}
