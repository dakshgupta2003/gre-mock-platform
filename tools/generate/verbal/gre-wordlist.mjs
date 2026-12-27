/**
 * Curated GRE-level vocabulary, grouped by semantic field.
 *
 * This list is my own compilation of words at the level the GRE actually tests,
 * written here rather than copied from any prep publisher's word list. The
 * grouping is what makes generation safe: a sentence frame declares the field
 * it needs, and only words from that field can fill its blank.
 *
 * WordNet supplies the synonymy; this file supplies the register and the
 * semantic bucket. Neither alone is enough — WordNet knows that "frugal" and
 * "economical" are synonyms but not that they belong in a sentence about
 * spending, and a bucket alone cannot prove two words mean the same thing.
 */

export const FIELDS = {
  praise: ['laud', 'extol', 'acclaim', 'commend', 'exalt', 'venerate', 'revere', 'eulogize'],
  criticism: ['censure', 'rebuke', 'reproach', 'castigate', 'denounce', 'upbraid', 'admonish', 'decry'],
  abundance: ['plethora', 'surfeit', 'profusion', 'copious', 'abundant', 'prolific', 'teeming', 'bountiful'],
  scarcity: ['dearth', 'paucity', 'scant', 'meager', 'sparse', 'scarce', 'exiguous', 'negligible'],
  stubbornness: ['obstinate', 'obdurate', 'intransigent', 'recalcitrant', 'adamant', 'implacable', 'dogged', 'inflexible'],
  changeability: ['capricious', 'mercurial', 'fickle', 'volatile', 'erratic', 'mutable', 'protean', 'inconstant'],
  clarity: ['lucid', 'perspicuous', 'cogent', 'coherent', 'intelligible', 'explicit', 'transparent'],
  obscurity: ['abstruse', 'recondite', 'opaque', 'arcane', 'esoteric', 'turgid', 'impenetrable', 'cryptic'],
  brevity: ['terse', 'laconic', 'succinct', 'concise', 'pithy', 'curt', 'brusque'],
  verbosity: ['verbose', 'prolix', 'garrulous', 'loquacious', 'voluble', 'rambling', 'diffuse'],
  calm: ['placid', 'serene', 'tranquil', 'equanimity', 'composure', 'imperturbable', 'unflappable', 'sedate'],
  agitation: ['perturb', 'agitate', 'disquiet', 'fluster', 'rattle', 'unnerve', 'discompose'],
  deference: ['deferential', 'obsequious', 'servile', 'sycophantic', 'fawning', 'submissive', 'compliant'],
  defiance: ['insubordinate', 'refractory', 'mutinous', 'seditious', 'contumacious', 'rebellious'],
  generosity: ['munificent', 'magnanimous', 'philanthropic', 'altruistic', 'beneficent', 'liberal', 'lavish'],
  stinginess: ['parsimonious', 'miserly', 'niggardly', 'frugal', 'thrifty', 'penurious', 'avaricious'],
  honesty: ['candid', 'forthright', 'ingenuous', 'veracious', 'scrupulous', 'guileless', 'frank'],
  deceit: ['duplicitous', 'mendacious', 'disingenuous', 'specious', 'spurious', 'dissemble', 'prevaricate'],
  boldness: ['audacious', 'intrepid', 'dauntless', 'temerity', 'brazen', 'undaunted', 'valiant'],
  timidity: ['diffident', 'timorous', 'reticent', 'tentative', 'apprehensive', 'craven', 'pusillanimous'],
  harmony: ['concord', 'accord', 'amity', 'rapprochement', 'consonance', 'congruent', 'reconcile'],
  discord: ['discord', 'rancor', 'enmity', 'acrimony', 'schism', 'dissension', 'contentious', 'fractious'],
  decline: ['atrophy', 'wane', 'dwindle', 'languish', 'moribund', 'desiccate', 'attenuate', 'abate'],
  revival: ['resurgence', 'renaissance', 'rejuvenate', 'revitalize', 'reinvigorate', 'resuscitate'],
  harshness: ['austere', 'ascetic', 'draconian', 'stringent', 'severe', 'punitive', 'exacting'],
  mildness: ['lenient', 'clement', 'indulgent', 'permissive', 'benign', 'temperate', 'mollify'],
  enthusiasm: ['zealous', 'ardent', 'fervent', 'avid', 'effusive', 'exuberant', 'fervid'],
  apathy: ['indifferent', 'phlegmatic', 'lethargic', 'torpid', 'listless', 'languid', 'insouciant'],
  prudence: ['circumspect', 'judicious', 'prudent', 'discreet', 'cautious', 'wary', 'astute'],
  recklessness: ['impetuous', 'rash', 'precipitate', 'imprudent', 'heedless', 'foolhardy', 'incautious'],
  humility: ['humility', 'modest', 'unassuming', 'unpretentious', 'demure', 'deprecate'],
  arrogance: ['hubris', 'haughty', 'imperious', 'supercilious', 'disdainful', 'insolent', 'presumptuous'],
  complexity: ['labyrinthine', 'convoluted', 'byzantine', 'intricate', 'tortuous', 'complicated'],
  transience: ['ephemeral', 'evanescent', 'fleeting', 'transitory', 'fugitive', 'momentary'],
  permanence: ['enduring', 'perennial', 'abiding', 'immutable', 'indelible', 'perpetual'],
  pretension: ['ostentatious', 'pretentious', 'grandiose', 'bombastic', 'grandiloquent', 'affected'],
  insight: ['perspicacious', 'sagacious', 'discerning', 'percipient', 'acumen', 'erudite'],
  obstruction: ['impede', 'hinder', 'thwart', 'stymie', 'obstruct', 'forestall', 'encumber'],
  support: ['bolster', 'buttress', 'corroborate', 'substantiate', 'vindicate', 'fortify'],
  weakening: ['undermine', 'enervate', 'debilitate', 'vitiate', 'enfeeble', 'sap'],
  concealment: ['clandestine', 'surreptitious', 'covert', 'furtive', 'stealthy', 'subterfuge'],
  openness: ['overt', 'manifest', 'patent', 'conspicuous', 'salient', 'palpable'],
  innovation: ['novel', 'unprecedented', 'pioneering', 'inventive', 'original'],
  imitation: ['derivative', 'hackneyed', 'trite', 'banal', 'insipid', 'platitude', 'prosaic'],
};

export const GRE_WORDS = [...new Set(Object.values(FIELDS).flat())];

/** field name for a word, or null */
export const fieldOf = (word) =>
  Object.entries(FIELDS).find(([, ws]) => ws.includes(word))?.[0] ?? null;

/**
 * Fields that mean roughly the opposite of each other. A distractor drawn from
 * an opposed field is a *good* distractor: wrong, but tempting to a reader who
 * has misread the sentence's polarity.
 */
export const OPPOSED = {
  praise: 'criticism', criticism: 'praise',
  abundance: 'scarcity', scarcity: 'abundance',
  stubbornness: 'changeability', changeability: 'stubbornness',
  clarity: 'obscurity', obscurity: 'clarity',
  brevity: 'verbosity', verbosity: 'brevity',
  calm: 'agitation', agitation: 'calm',
  deference: 'defiance', defiance: 'deference',
  generosity: 'stinginess', stinginess: 'generosity',
  honesty: 'deceit', deceit: 'honesty',
  boldness: 'timidity', timidity: 'boldness',
  harmony: 'discord', discord: 'harmony',
  decline: 'revival', revival: 'decline',
  harshness: 'mildness', mildness: 'harshness',
  enthusiasm: 'apathy', apathy: 'enthusiasm',
  prudence: 'recklessness', recklessness: 'prudence',
  humility: 'arrogance', arrogance: 'humility',
  transience: 'permanence', permanence: 'transience',
  insight: 'imitation',
  obstruction: 'support', support: 'obstruction',
  concealment: 'openness', openness: 'concealment',
  innovation: 'imitation', imitation: 'innovation',
  weakening: 'support',
  complexity: 'clarity',
  pretension: 'humility',
};

/**
 * Part of speech as the GRE actually uses each word.
 *
 * WordNet is authoritative on synonymy but too permissive on part of speech for
 * this purpose: it records a noun sense of "adamant" (a legendary hard stone)
 * and of "precipitate" (a chemical deposit), which let both words into noun
 * blanks and produced ungrammatical sentences. These tags override WordNet when
 * a slot's part of speech is checked.
 *
 * Anything not listed here is treated as an adjective.
 */
export const NOUNS = new Set([
  'plethora', 'surfeit', 'profusion', 'dearth', 'paucity',
  'equanimity', 'composure', 'concord', 'accord', 'amity', 'rapprochement',
  'discord', 'rancor', 'enmity', 'acrimony', 'schism', 'dissension',
  'resurgence', 'humility', 'hubris', 'temerity', 'acumen', 'subterfuge', 'platitude',
]);

export const VERBS = new Set([
  'laud', 'extol', 'acclaim', 'commend', 'exalt', 'venerate', 'revere', 'eulogize',
  'censure', 'rebuke', 'reproach', 'castigate', 'denounce', 'upbraid', 'admonish', 'decry',
  'perturb', 'agitate', 'disquiet', 'fluster', 'rattle', 'unnerve', 'discompose',
  'dissemble', 'prevaricate', 'reconcile', 'mollify', 'deprecate',
  'atrophy', 'wane', 'dwindle', 'languish', 'desiccate', 'attenuate', 'abate',
  'rejuvenate', 'revitalize', 'reinvigorate', 'resuscitate',
  'impede', 'hinder', 'thwart', 'stymie', 'obstruct', 'forestall', 'encumber',
  'bolster', 'buttress', 'corroborate', 'substantiate', 'vindicate', 'fortify',
  'undermine', 'enervate', 'debilitate', 'vitiate', 'enfeeble', 'sap',
]);

/** 'n' | 'v' | 'a' — the single part of speech this word fills a blank as. */
export function greaPos(word) {
  if (NOUNS.has(word)) return 'n';
  if (VERBS.has(word)) return 'v';
  return 'a';
}
