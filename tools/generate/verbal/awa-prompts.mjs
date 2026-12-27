/**
 * Analytical Writing Issue prompts.
 *
 * The current test has one task: "Analyze an Issue", 30 minutes.
 *
 * ETS publishes its own Issue pool for practice, and that pool is ETS's
 * copyrighted material. None of it is reproduced here. What is reproduced is the
 * *structure*, which is not copyrightable: a contestable general claim about
 * policy, education, technology or society, followed by one of a small number of
 * standard instruction variants telling the writer what to address.
 *
 * Practising on the real pool is worthwhile; the app links to the ETS PDF for
 * that. These prompts exist so a timed mock can run without storing ETS text.
 */

/**
 * Each statement is tagged with its grammatical form, because the instruction
 * variants are not interchangeable. An instruction that says "the recommendation"
 * needs a recommendation, one that says "the policy" needs a policy, and the
 * two-views variant needs a prompt that actually presents two views. Pairing
 * them blindly produced prompts that asked the writer to address "both of the
 * views presented" when only one was.
 *
 * kind: 'claim'          - a contestable assertion
 *       'recommendation' - says what someone should do
 *       'policy'         - a course of action an institution might adopt
 *       'two-views'      - sets two positions against each other
 */
export const ISSUE_STATEMENTS = [
  { kind: 'policy', text: 'Governments should fund scientific research whose practical benefits cannot be predicted in advance.' },
  { kind: 'claim', text: 'A society is better served by educating its citizens broadly than by training them for specific occupations.' },
  { kind: 'claim', text: 'The most effective leaders are those willing to change their positions when circumstances change.' },
  { kind: 'claim', text: 'Institutions that preserve tradition contribute more to a society than those that promote innovation.' },
  { kind: 'claim', text: 'People learn more from their failures than from their successes.' },
  { kind: 'claim', text: 'Technological progress tends to widen rather than narrow the gap between rich and poor.' },
  { kind: 'claim', text: 'Experts should have greater influence over public policy than the general public does.' },
  { kind: 'policy', text: 'A nation should prioritise protecting its natural environment over expanding its economy.' },
  { kind: 'recommendation', text: 'Universities should require every student to study subjects outside their chosen field.' },
  { kind: 'claim', text: 'Competition among individuals produces better results than cooperation does.' },
  { kind: 'claim', text: 'The study of history is more valuable to a society than the study of contemporary affairs.' },
  { kind: 'claim', text: 'Public figures should expect their private lives to be subject to scrutiny.' },
  { kind: 'policy', text: 'Cities should restrict private vehicles in their centres even at the cost of convenience.' },
  { kind: 'claim', text: 'Works of art are best judged by their influence rather than by the intentions of their makers.' },
  { kind: 'claim', text: 'Organisations function best when authority is distributed rather than concentrated.' },
  { kind: 'policy', text: 'A country should accept a lower standard of living in exchange for greater economic equality.' },
  { kind: 'recommendation', text: 'Students should be assessed by continuous coursework rather than by final examinations.' },
  { kind: 'claim', text: 'The pace of modern communication has made careful thought more difficult, not less.' },
  { kind: 'recommendation', text: 'Societies should judge their progress by the condition of their least advantaged members.' },
  { kind: 'claim', text: 'Scientific claims deserve public trust only when the evidence behind them is open to inspection.' },
  { kind: 'two-views', text: 'Some people believe that a government\u2019s first duty is to protect its citizens from risk. Others believe that its first duty is to leave them free to take risks of their own choosing.' },
  { kind: 'two-views', text: 'Some argue that the value of a university education lies in the knowledge it imparts. Others argue that it lies in the habits of mind it develops, whatever the subject.' },
  { kind: 'two-views', text: 'Some hold that difficult problems are best solved by specialists working deeply in one field. Others hold that they are best solved by generalists who can draw on several.' },
];

/**
 * The instruction variants, each with the statement kinds it can be used with.
 * Paraphrased in my own words; ETS's published pool is not reproduced here.
 */
export const ISSUE_INSTRUCTIONS = [
  { accepts: ['claim', 'recommendation', 'policy'],
    text: 'Write a response in which you discuss the extent to which you agree or disagree with the statement and explain your reasoning. In developing and supporting your position, consider the ways in which the statement might or might not hold true, and explain how those considerations shape your view.' },
  { accepts: ['recommendation'],
    text: 'Write a response in which you discuss the extent to which you agree or disagree with the recommendation and explain your reasoning. In developing and supporting your position, describe specific circumstances in which adopting the recommendation would or would not be advantageous, and explain how those circumstances shape your position.' },
  { accepts: ['policy'],
    text: 'Write a response in which you discuss your views on the policy and explain your reasoning. In developing and supporting your position, describe specific circumstances in which adopting the policy would or would not be advantageous, and explain how those circumstances shape your position.' },
  { accepts: ['claim', 'recommendation', 'policy'],
    text: 'Write a response in which you discuss the extent to which you agree or disagree with the claim. In developing and supporting your position, be sure to address the most compelling reasons or examples that could be used to challenge your position.' },
  { accepts: ['two-views'],
    text: 'Write a response in which you discuss which view more closely aligns with your own position and explain your reasoning. In developing and supporting your position, address both of the views presented.' },
];

export function generateIssuePrompt(rng) {
  const statement = rng.pick(ISSUE_STATEMENTS);
  const usable = ISSUE_INSTRUCTIONS.filter((i) => i.accepts.includes(statement.kind));
  if (!usable.length) throw new Error(`no instruction variant accepts a "${statement.kind}" statement`);
  const instructions = rng.pick(usable);
  return {
    id: `awa-${hash(statement.text + instructions.text)}`,
    html: `<p><strong>${statement.text}</strong></p>`,
    instructionsHtml: `<p>${instructions.text}</p>`,
    statement: statement.text,
    kind: statement.kind,
  };
}

/** Every statement must have at least one instruction variant that fits it. */
export function unpairableStatements() {
  return ISSUE_STATEMENTS.filter((s) => !ISSUE_INSTRUCTIONS.some((i) => i.accepts.includes(s.kind)));
}

function hash(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
