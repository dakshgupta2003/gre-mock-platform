import type { Tier } from '../types';

/**
 * Raw-to-scaled conversion.
 *
 * ETS does not publish its conversion tables, and the real conversion depends on
 * the difficulty of the specific section pair delivered. Everything below is an
 * ESTIMATE constructed for this app: an anchor curve over the 130-170 scale with
 * a tier adjustment, so that the same raw score on a harder second section
 * yields a higher estimate. It is shown to the user labelled as an estimate and
 * must not be read as a predicted GRE score.
 *
 * The honest outputs are the raw counts and the per-area breakdown. This table
 * exists because a bare raw score is hard to track over time, not because it is
 * accurate.
 */
export const SCALE_TABLE_VERSION = 'estimate-v1';

const TIER_OFFSET: Record<Tier, number> = { easy: -3, medium: 0, hard: 3 };

/**
 * Maps 0..27 correct to a base scaled score. Deliberately compressed at the top:
 * on the real test the last few points cost far more than the first few.
 */
const BASE: number[] = [
  130, 131, 132, 133, 134, 136, 137, 139, 140, 142,
  143, 145, 146, 148, 149, 151, 152, 154, 155, 157,
  158, 160, 161, 163, 164, 166, 168, 170,
];

export function scaledEstimate(raw: number, outOf: number, tier: Tier): number {
  const clamped = Math.max(0, Math.min(raw, outOf));
  // Normalise to the 27-question scale the table is built for.
  const idx = Math.round((clamped / outOf) * (BASE.length - 1));
  const base = BASE[idx];
  const adjusted = base + TIER_OFFSET[tier];
  return Math.max(130, Math.min(170, adjusted));
}

/** Second-section difficulty, chosen from first-section performance. */
export function routeTier(rawSection1: number, outOfSection1: number): Tier {
  const pct = rawSection1 / outOfSection1;
  if (pct < 0.45) return 'easy';
  if (pct < 0.8) return 'medium';
  return 'hard';
}
