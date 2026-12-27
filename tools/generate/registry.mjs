import { arithmeticTemplates } from './templates/arithmetic.mjs';
import { algebraTemplates } from './templates/algebra.mjs';
import { geometryTemplates } from './templates/geometry.mjs';
import { dataAnalysisTemplates } from './templates/dataAnalysis.mjs';

export const TEMPLATES = [
  ...arithmeticTemplates,
  ...algebraTemplates,
  ...geometryTemplates,
  ...dataAnalysisTemplates,
];

export const byId = Object.fromEntries(TEMPLATES.map((t) => [t.id, t]));

export function templatesFor({ difficulty, contentArea } = {}) {
  return TEMPLATES.filter((t) =>
    (!difficulty || t.difficulty === difficulty) &&
    (!contentArea || t.contentArea.startsWith(contentArea)));
}
