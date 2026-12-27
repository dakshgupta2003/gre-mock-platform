/**
 * Structural validation for generated items. Runs on every item before it can
 * enter a section. A template bug should fail here, loudly, rather than show up
 * as a wrong answer in a mock test.
 */
import { round } from './rng.mjs';

const TYPES = new Set([
  'quantitative_comparison',
  'multiple_choice_single',
  'multiple_choice_multi',
  'numeric_entry',
]);

export function validateItem(item) {
  const errs = [];
  const E = (m) => errs.push(`${item.templateId ?? '?'}[seed=${item.seed ?? '?'}]: ${m}`);

  if (!TYPES.has(item.type)) E(`unknown type "${item.type}"`);
  // A Quantitative Comparison item often has no stem at all: the two
  // quantities are the whole question. Only require a stem for other types.
  const hasQuantities = Boolean(item.quantityA && item.quantityB);
  if (!hasQuantities && (!item.stemHtml || !String(item.stemHtml).trim())) E('empty stem');
  if (!item.explanationHtml || !String(item.explanationHtml).trim()) E('missing explanation');
  if (!item.contentArea) E('missing contentArea');
  if (!['easy', 'medium', 'hard'].includes(item.difficulty)) E(`bad difficulty "${item.difficulty}"`);

  // Unsubstituted template placeholder left in the rendered text.
  const text = `${item.stemHtml} ${item.explanationHtml} ${item.quantityA ?? ''} ${item.quantityB ?? ''}`;
  if (/\$\{|\bundefined\b|\bNaN\b|\[object Object\]/.test(text)) E('rendered text contains undefined/NaN/placeholder');

  // A figure fails differently from text: a NaN in a path or a width leaves the
  // SVG syntactically fine and visually empty or wrong, with nothing thrown. So
  // the same placeholder check runs over the figure, plus a check that it is an
  // SVG root at all and declares a viewBox, without which it will not scale.
  if (item.figureSvg !== undefined) {
    const fig = String(item.figureSvg);
    if (!/^<svg\b/.test(fig)) E('figureSvg does not start with an <svg> element');
    if (!/viewBox="[^"]+"/.test(fig)) E('figureSvg has no viewBox');
    if (/\$\{|\bundefined\b|\bNaN\b|\[object Object\]/.test(fig)) E('figureSvg contains undefined/NaN/placeholder');
    if (!/<title>/.test(fig)) E('figureSvg has no <title> for screen readers');
  }

  if (item.type === 'quantitative_comparison') {
    if (!item.quantityA || !item.quantityB) E('QC missing a quantity');
    if (item.choices?.length !== 4) E(`QC must have exactly 4 choices, got ${item.choices?.length}`);
    if (!['A', 'B', 'C', 'D'].includes(item.answer?.correct)) E(`QC key "${item.answer?.correct}" not in A-D`);
    if (item.answer?.correct === 'D' && !item._derived?.witnesses) E('QC answered D without indeterminacy witnesses');
  }

  if (item.type === 'multiple_choice_single' || item.type === 'multiple_choice_multi') {
    const n = item.choices?.length ?? 0;
    if (n < 3) E(`only ${n} choices`);
    const htmls = (item.choices ?? []).map((c) => String(c.html).trim());
    if (new Set(htmls).size !== htmls.length) E('duplicate rendered choices');
    if (htmls.some((h) => !h)) E('blank choice');
    const ids = (item.choices ?? []).map((c) => c.id);
    if (new Set(ids).size !== ids.length) E('duplicate choice ids');

    if (item.type === 'multiple_choice_single') {
      if (!ids.includes(item.answer?.correct)) E(`key "${item.answer?.correct}" is not a choice id`);
    } else {
      const k = item.answer?.correct ?? [];
      if (!Array.isArray(k) || k.length < 1) E('multi-select with no correct answer');
      if (k.length === n) E('every choice marked correct');
      if (k.some((c) => !ids.includes(c))) E('a key is not a choice id');
      if (new Set(k).size !== k.length) E('duplicate keys');
    }
  }

  if (item.type === 'numeric_entry') {
    if (item.choices?.length) E('numeric entry must have no choices');
    if (!Number.isFinite(item.answer?.value)) E(`non-finite answer ${item.answer?.value}`);
    // An integer-looking answer with long decimal tail usually means a float bug.
    const v = item.answer.value;
    if (Math.abs(v - round(v, 4)) > 1e-9) E(`answer ${v} has more precision than the item asks for`);
  }

  return errs;
}

/**
 * Independent re-check of a QC key. The builder derived the key by comparing
 * the two quantities; this recomputes the comparison from the stored values, so
 * a sign error in a builder cannot pass silently.
 */
export function recheckQc(item) {
  if (item.type !== 'quantitative_comparison') return [];
  if (item.answer.correct === 'D') return [];
  const { a, b } = item._derived ?? {};
  if (a === undefined || b === undefined) return [`${item.templateId}: QC has no stored quantities to recheck`];
  const expect = Math.abs(a - b) < 1e-9 ? 'C' : a > b ? 'A' : 'B';
  return expect === item.answer.correct
    ? []
    : [`${item.templateId}[seed=${item.seed}]: key ${item.answer.correct} but A=${a}, B=${b} implies ${expect}`];
}

export function validateAll(items) {
  return items.flatMap((i) => [...validateItem(i), ...recheckQc(i)]);
}
