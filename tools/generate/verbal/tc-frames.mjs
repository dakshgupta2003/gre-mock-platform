/**
 * Text Completion frames.
 *
 * ETS Text Completion has one, two, or three blanks: five choices for a single
 * blank, three choices per blank for two- and three-blank items. All blanks
 * must be right; there is no partial credit.
 *
 * Each blank declares the semantic `field` its answer must come from. The
 * sentence must make that field inevitable, so every frame carries an explicit
 * clue: a contrast marker (though, despite, far from), a causal link, or a
 * restatement. The generator fills each blank from the declared field and draws
 * distractors from other fields, so exactly one choice per blank can be right.
 *
 * `{1}`, `{2}`, `{3}` mark the blanks in order.
 */
export const TC_FRAMES = [
  // ---- single blank ----
  { blanks: [{ field: 'scarcity', slot: 'noun-quantity' }],
    text: 'Far from the abundance the brochures had promised, the expedition found a {1} of provisions at the depot, barely enough for a week.' },
  { blanks: [{ field: 'stubbornness', slot: 'adj-person' }],
    text: 'Colleagues who expected the chairman to soften after the vote found him as {1} as ever, repeating the position he had held for a decade.' },
  { blanks: [{ field: 'obscurity', slot: 'adj-prose' }],
    text: 'Although the lecture was advertised as an introduction for non-specialists, its argument proved so {1} that most of the audience left unsure what had been claimed.' },
  { blanks: [{ field: 'transience', slot: 'adj-time' }],
    text: 'Whatever advantage the early patent conferred was {1} , eroded within two years by competitors who simply designed around it.' },
  { blanks: [{ field: 'imitation', slot: 'adj-prose' }],
    text: 'Reviewers who had hoped for something original instead found the collection {1} , each poem echoing a better-known predecessor.' },
  { blanks: [{ field: 'prudence', slot: 'adj-person' }],
    text: 'Given how little was known about the drug\u2019s long-term effects, the committee\u2019s {1} recommendation \u2014 further trials before approval \u2014 was hard to fault.' },
  { blanks: [{ field: 'concealment', slot: 'adj-action' }],
    text: 'The transfers were deliberately {1} , routed through three intermediaries so that no single ledger would show the whole transaction.' },
  { blanks: [{ field: 'obstruction', slot: 'verb-obj-thing' }],
    text: 'The new licensing requirement, whatever its intent, has done much to {1} the small producers it was meant to protect.' },
  { blanks: [{ field: 'support', slot: 'verb-obj-claim' }],
    text: 'Until the field notes surfaced, nothing existed to {1} the geologist\u2019s claim, and her colleagues had treated it as speculation.' },
  { blanks: [{ field: 'arrogance', slot: 'adj-person' }],
    text: 'His {1} dismissal of the technicians\u2019 warnings \u2014 delivered without so much as reading their report \u2014 cost the project a year.' },

  // ---- two blanks ----
  { blanks: [{ field: 'brevity', slot: 'adj-prose' }, { field: 'verbosity', slot: 'adj-person' }],
    text: 'Her written opinions were {1} , rarely running past a page, which made her reputation as a {2} speaker in chambers all the more surprising to those who knew only her judgments.' },
  { blanks: [{ field: 'praise', slot: 'verb-obj-person' }, { field: 'criticism', slot: 'verb-obj-person' }],
    text: 'Contemporaries were quick to {1} the general for the victory, and equally quick to {2} him when the same tactics failed a year later.' },
  { blanks: [{ field: 'clarity', slot: 'adj-prose' }, { field: 'complexity', slot: 'adj-prose' }],
    text: 'The first chapter is a model of exposition, {1} enough for an undergraduate; the second, by contrast, is so {2} that its own author concedes it needs a diagram.' },
  { blanks: [{ field: 'generosity', slot: 'adj-person' }, { field: 'stinginess', slot: 'adj-person' }],
    text: 'Publicly {1} \u2014 his name appears on two hospital wings \u2014 he was privately {2} , querying every expense his household submitted.' },
  { blanks: [{ field: 'calm', slot: 'adj-person' }, { field: 'agitation', slot: 'verb-obj-person' }],
    text: 'She had seemed entirely {1} throughout the inquiry, so it was striking that one question about the dates should so visibly {2} her.' },
  // Blanks must be numbered in reading order. An earlier version of this frame
  // put {2} before {1}, which mislabelled the answer columns against what the
  // reader sees.
  { blanks: [{ field: 'permanence', slot: 'adj-time' }, { field: 'transience', slot: 'adj-time' }],
    text: 'The exhibition argues that what looked {1} in Roman architecture was often improvised, while the {2} decorations we dismiss as ornament were in fact replaced every generation.' },
  { blanks: [{ field: 'deceit', slot: 'adj-argument' }, { field: 'insight', slot: 'adj-person' }],
    text: 'The argument is {1} \u2014 it survives only until someone checks the second premise \u2014 and it is remarkable that so {2} a reader as Hume let it pass unchallenged.' },
  { blanks: [{ field: 'boldness', slot: 'adj-person' }, { field: 'recklessness', slot: 'adj-person' }],
    text: 'Whether the crossing was {1} or merely {2} depends entirely on what the captain knew about the ice, and the log is silent on that point.' },

  // ---- three blanks ----
  { blanks: [{ field: 'clarity', slot: 'adj-prose' }, { field: 'obstruction', slot: 'verb-obj-thing' }, { field: 'imitation', slot: 'adj-prose' }],
    text: 'The style guide was admirably {1} , yet in practice it did more to {2} good writing than to encourage it, since reviewers applied its examples so literally that submissions became uniformly {3} .' },
  { blanks: [{ field: 'scarcity', slot: 'noun-quantity' }, { field: 'stubbornness', slot: 'adj-person' }, { field: 'discord', slot: 'noun-state' }],
    text: 'A {1} of reliable data left each faction free to assert what it preferred; the negotiators grew steadily more {2} ; and what had begun as a technical review ended in open {3} .' },
  { blanks: [{ field: 'pretension', slot: 'adj-thing' }, { field: 'harshness', slot: 'adj-thing' }, { field: 'permanence', slot: 'adj-time' }],
    text: 'Critics at the time found the facade {1} and the interior needlessly {2} , yet the building\u2019s reputation has proved {3} , and it is now among the most visited in the city.' },
];

export const framesWithBlanks = (n) => TC_FRAMES.filter((f) => f.blanks.length === n);

/**
 * Placeholders must appear in reading order, or the answer columns will be
 * labelled against a different blank than the one the reader is looking at.
 */
export function framesOutOfOrder() {
  return TC_FRAMES.filter((f) => {
    const seen = [...f.text.matchAll(/\{(\d)\}/g)].map((m) => Number(m[1]));
    return seen.some((n, i) => n !== i + 1);
  });
}
