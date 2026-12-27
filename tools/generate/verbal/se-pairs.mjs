/**
 * Approved Sentence Equivalence synonym pairs.
 *
 * Every entry below was verified against Open English WordNet (the two or more
 * words genuinely share the synset named in `synset`) and then checked by hand
 * for sense, because sharing a synset is necessary but not sufficient. WordNet
 * reports that "lucid" and "transparent" share a synset, but that synset means
 * *transmitting light*, so the pair is useless in a sentence about prose. Those
 * mismatches are rejected here rather than filtered at generation time.
 *
 * `slot` says what kind of blank the pair can fill. A frame declares the same,
 * so a verb that takes a person as object never lands in a frame about an
 * argument.
 *
 * Rejected, and why:
 *   oewn-00433489-s  lucid = transparent      physical light, not clarity of prose
 *   oewn-00303750-s  placid = tranquil        specific to a body of water
 *   oewn-01251747-s  fervent = fervid         archaic sense: literally hot
 *   oewn-02705946-v  accord = concord         "go together" reads oddly as a verb
 *   oewn-02403542-s  ostentatious/pretentious duplicate of oewn-01854283-a
 *   oewn-00793949-s  fawning = sycophantic    subsumed by the three-word synset
 */

export const SE_PAIRS = [
  // --- adjectives describing prose, argument, or style ---
  { synset: 'oewn-00430851-s', words: ['lucid', 'perspicuous'], field: 'clarity', slot: 'adj-prose' },
  { synset: 'oewn-00902519-s', words: ['abstruse', 'recondite'], field: 'obscurity', slot: 'adj-prose' },
  { synset: 'oewn-00549861-s', words: ['curt', 'laconic', 'terse'], field: 'brevity', slot: 'adj-prose' },
  { synset: 'oewn-02392645-s', words: ['garrulous', 'loquacious'], field: 'verbosity', slot: 'adj-person' },
  { synset: 'oewn-02184401-s', words: ['convoluted', 'labyrinthine', 'tortuous'], field: 'complexity', slot: 'adj-prose' },
  { synset: 'oewn-01693210-s', words: ['banal', 'hackneyed', 'trite'], field: 'imitation', slot: 'adj-prose' },
  { synset: 'oewn-01854283-a', words: ['ostentatious', 'pretentious'], field: 'pretension', slot: 'adj-thing' },
  { synset: 'oewn-02471438-s', words: ['specious', 'spurious'], field: 'deceit', slot: 'adj-argument' },
  { synset: 'oewn-01622528-s', words: ['manifest', 'palpable', 'patent'], field: 'openness', slot: 'adj-thing' },

  // --- adjectives describing a person's manner or disposition ---
  { synset: 'oewn-01964522-s', words: ['obdurate', 'obstinate'], field: 'stubbornness', slot: 'adj-person' },
  { synset: 'oewn-01028427-s', words: ['adamant', 'intransigent'], field: 'stubbornness', slot: 'adj-person' },
  { synset: 'oewn-00346106-s', words: ['erratic', 'fickle', 'mercurial'], field: 'changeability', slot: 'adj-person' },
  { synset: 'oewn-01932107-s', words: ['coherent', 'lucid'], field: 'clarity', slot: 'adj-person' },
  { synset: 'oewn-00643682-s', words: ['brusque', 'curt'], field: 'brevity', slot: 'adj-person' },
  { synset: 'oewn-00531862-s', words: ['serene', 'tranquil'], field: 'calm', slot: 'adj-person' },
  { synset: 'oewn-00532252-s', words: ['imperturbable', 'unflappable'], field: 'calm', slot: 'adj-person' },
  { synset: 'oewn-02188861-s', words: ['fawning', 'obsequious', 'sycophantic'], field: 'deference', slot: 'adj-person' },
  { synset: 'oewn-01115676-s', words: ['lavish', 'munificent'], field: 'generosity', slot: 'adj-person' },
  { synset: 'oewn-00360725-s', words: ['beneficent', 'philanthropic'], field: 'generosity', slot: 'adj-person' },
  { synset: 'oewn-01117858-s', words: ['parsimonious', 'penurious'], field: 'stinginess', slot: 'adj-person' },
  { synset: 'oewn-00768027-s', words: ['candid', 'forthright', 'frank'], field: 'honesty', slot: 'adj-person' },
  { synset: 'oewn-00250985-s', words: ['audacious', 'dauntless', 'intrepid'], field: 'boldness', slot: 'adj-person' },
  { synset: 'oewn-00156411-s', words: ['audacious', 'brazen'], field: 'boldness', slot: 'adj-person' },
  { synset: 'oewn-01796896-s', words: ['austere', 'severe'], field: 'harshness', slot: 'adj-thing' },
  { synset: 'oewn-00009637-s', words: ['ascetic', 'austere'], field: 'harshness', slot: 'adj-person' },
  { synset: 'oewn-01767671-s', words: ['indulgent', 'lenient'], field: 'mildness', slot: 'adj-person' },
  { synset: 'oewn-00889495-s', words: ['avid', 'zealous'], field: 'enthusiasm', slot: 'adj-person' },
  { synset: 'oewn-01730449-s', words: ['ardent', 'fervent', 'fervid'], field: 'enthusiasm', slot: 'adj-person' },
  { synset: 'oewn-01904557-s', words: ['circumspect', 'discreet'], field: 'prudence', slot: 'adj-person' },
  { synset: 'oewn-00251605-s', words: ['foolhardy', 'rash'], field: 'recklessness', slot: 'adj-person' },
  { synset: 'oewn-01897176-s', words: ['disdainful', 'haughty', 'imperious', 'supercilious'], field: 'arrogance', slot: 'adj-person' },
  { synset: 'oewn-02580114-s', words: ['perspicacious', 'sagacious'], field: 'insight', slot: 'adj-person' },
  { synset: 'oewn-01710918-s', words: ['clandestine', 'surreptitious'], field: 'concealment', slot: 'adj-action' },
  { synset: 'oewn-02096119-s', words: ['furtive', 'stealthy', 'surreptitious'], field: 'concealment', slot: 'adj-action' },

  // --- adjectives of duration ---
  { synset: 'oewn-01760804-s', words: ['ephemeral', 'transitory'], field: 'transience', slot: 'adj-time' },
  { synset: 'oewn-01445988-s', words: ['fleeting', 'fugitive', 'momentary'], field: 'transience', slot: 'adj-time' },
  { synset: 'oewn-01759375-s', words: ['abiding', 'enduring'], field: 'permanence', slot: 'adj-time' },

  // --- verbs ---
  { synset: 'oewn-00862284-v', words: ['exalt', 'extol', 'laud'], field: 'praise', slot: 'verb-obj-person' },
  { synset: 'oewn-01782485-v', words: ['revere', 'venerate'], field: 'praise', slot: 'verb-obj-person' },
  { synset: 'oewn-00827636-v', words: ['reproach', 'upbraid'], field: 'criticism', slot: 'verb-obj-person' },
  { synset: 'oewn-01768023-v', words: ['disquiet', 'perturb'], field: 'agitation', slot: 'verb-obj-person' },
  { synset: 'oewn-02456614-v', words: ['hinder', 'impede'], field: 'obstruction', slot: 'verb-obj-thing' },
  { synset: 'oewn-02563025-v', words: ['hinder', 'obstruct', 'stymie'], field: 'obstruction', slot: 'verb-obj-thing' },
  { synset: 'oewn-00667804-v', words: ['corroborate', 'substantiate'], field: 'support', slot: 'verb-obj-claim' },
  { synset: 'oewn-00390309-v', words: ['debilitate', 'enfeeble'], field: 'weakening', slot: 'verb-obj-thing' },

  // --- nouns ---
  { synset: 'oewn-05124440-n', words: ['dearth', 'paucity'], field: 'scarcity', slot: 'noun-quantity' },
  { synset: 'oewn-04910990-n', words: ['composure', 'equanimity'], field: 'calm', slot: 'noun-state' },
  { synset: 'oewn-07196206-n', words: ['discord', 'dissension'], field: 'discord', slot: 'noun-state' },
];

export const SLOTS = [...new Set(SE_PAIRS.map((p) => p.slot))];
