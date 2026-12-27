/**
 * Type surface for the question generators.
 *
 * The generators are plain ESM in tools/generate, shared by the Node CLIs and by
 * the app, so they carry no TypeScript of their own. These declarations are the
 * contract the app relies on; they are deliberately narrow, naming only what the
 * app actually calls.
 */
declare module '@gen/rng.mjs' {
  export interface Rng {
    (): number;
    int(min: number, max: number): number;
    pick<T>(arr: T[]): T;
    shuffle<T>(arr: T[]): T[];
    distinct(n: number, min: number, max: number): number[];
    sign(): number;
    seed: string | number;
  }
  export function makeRng(seed: string | number): Rng;
}

declare module '@gen/section.mjs' {
  import type { Section } from './types';
  export function generateQuantSection(opts: {
    seed: string;
    sectionNumber?: 1 | 2;
    tier?: 'easy' | 'medium' | 'hard';
  }): Section;
}

declare module '@gen/verbal/generate-se.mjs' {
  import type { Question } from './types';
  export function generateSentenceEquivalence(opts: { seed: string; difficulty?: string }): Question;
  export function verifySentenceEquivalence(item: Question): string[];
}

declare module '@gen/verbal/generate-tc.mjs' {
  import type { Question } from './types';
  export function generateTextCompletion(opts: { seed: string; difficulty?: string; blanks?: number }): Question;
  export function verifyTextCompletion(item: Question): string[];
}

declare module '@gen/verbal/lexicon.mjs' {
  export function setLexicon(obj: unknown): unknown;
  export function loadLexicon(): unknown;
  export function sharesSynset(a: string, b: string): boolean;
}

declare module '@gen/verbal/awa-prompts.mjs' {
  import type { Rng } from '@gen/rng.mjs';
  export function generateIssuePrompt(rng: Rng): {
    id: string; html: string; instructionsHtml: string; statement: string;
  };
  export const ISSUE_STATEMENTS: string[];
  export const ISSUE_INSTRUCTIONS: string[];
}

declare module '@content/lexicon.json' {
  const value: unknown;
  export default value;
}

declare module '@content/bank.json' {
  const value: unknown;
  export default value;
}
