/** Shared shapes for questions, sections and attempts. */

export type Measure = 'verbal' | 'quant' | 'awa';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type Tier = 'easy' | 'medium' | 'hard';

export type QuestionType =
  | 'reading_comprehension'
  | 'text_completion'
  | 'sentence_equivalence'
  | 'quantitative_comparison'
  | 'multiple_choice_single'
  | 'multiple_choice_multi'
  | 'numeric_entry'
  | 'essay';

export interface Choice { id: string; html: string }

export interface Passage {
  id: string;
  text: string;
  topic?: string;
  wordCount?: number;
  source: { name: string; url?: string; work?: string; license: string; attribution?: string };
}

export interface Question {
  id: string;
  measure: Measure;
  type: QuestionType;
  subtype?: 'single' | 'multi' | 'select_in_passage';
  difficulty: Difficulty;
  contentArea: string;
  stemHtml?: string;
  /**
   * An SVG diagram, generated from the same values as the stem. Present on most
   * geometry items; absent everywhere else, including on the one geometry item
   * whose answer is that the figure cannot be determined.
   */
  figureSvg?: string;
  passageId?: string;
  quantityA?: string;
  quantityB?: string;
  choices: Choice[];
  blanks?: { label: string; choices: Choice[] }[];
  blankCount?: number;
  answer: Answer;
  explanationHtml: string;
  calculatorAllowed?: boolean;
  license?: string;
  attribution?: string;
  position?: number;
}

export type Answer =
  | { correct: string }                       // single select, QC
  | { correct: string[] }                     // multi select, sentence equivalence
  | { blanks: string[][] }                    // text completion, one key per blank
  | { value: number; tolerance?: number; unit?: string | null; isFraction?: boolean }
  | { sentenceIndex: number; sentenceText?: string };

/** What the test-taker has entered for one question. */
export type Response =
  | { kind: 'single'; choiceId: string | null }
  | { kind: 'multi'; choiceIds: string[] }
  | { kind: 'blanks'; perBlank: (string | null)[] }
  | { kind: 'numeric'; text: string }
  | { kind: 'sentence'; sentenceIndex: number | null }
  | { kind: 'essay'; text: string };

export type SectionKey = 'awa' | 'v1' | 'v2' | 'q1' | 'q2';

export interface Section {
  sectionKey: SectionKey;
  measure: Measure;
  sectionNumber: 1 | 2;
  tier: Tier;
  questionCount: number;
  timeMinutes: number;
  questions: Question[];
  passages?: Record<string, Passage>;
  /** Analytical Writing only. */
  prompt?: { id: string; html: string; instructionsHtml: string };
}

export interface QuestionState {
  response: Response;
  marked: boolean;
  visitCount: number;
  msOnQuestion: number;
  firstSeenAt?: number;
  lastChangedAt?: number;
}

export interface SectionAttempt {
  sectionKey: SectionKey;
  deliveredQuestionIds: string[];
  tier: Tier;
  startedAt: number;
  /** Absolute epoch ms. The countdown is derived from this, never decremented. */
  deadlineAt: number;
  submittedAt?: number;
  submitReason?: 'manual' | 'expired';
  states: Record<string, QuestionState>;
}

/**
 * A full five-section mock, or a drill of a single section. The distinction is
 * carried on the attempt because it changes how the result should be read: a
 * one-section drill has no second section, so no adaptive routing happened and
 * only one measure was examined.
 */
export type AttemptKind = 'mock' | 'practice';

export interface Attempt {
  id: string;
  kind: AttemptKind;
  seed: string;
  startedAt: number;
  finishedAt?: number;
  status: 'in_progress' | 'submitted' | 'abandoned';
  sectionOrder: SectionKey[];
  currentIndex: number;
  sections: Record<string, Section>;
  sectionAttempts: Record<string, SectionAttempt>;
  essay?: { promptId: string; text: string; wordCount: number };
}

export interface MeasureScore {
  raw: number;
  outOf: number;
  tier: Tier;
  scaledEstimate: number;
}

export interface ScoreReport {
  attemptId: string;
  kind: AttemptKind;
  /** The sections actually delivered, so a drill's report can say which it was. */
  sectionsDelivered: SectionKey[];
  verbal: MeasureScore;
  quant: MeasureScore;
  awa: { selfScore: number | null; wordCount: number };
  byType: { type: string; correct: number; total: number }[];
  byContentArea: { area: string; correct: number; total: number }[];
  timing: { questionId: string; ms: number; correct: boolean; flag?: 'rushed' | 'stalled' | 'skipped' }[];
  scaleTableVersion: string;
}
