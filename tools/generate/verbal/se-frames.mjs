/**
 * Sentence frames for Sentence Equivalence.
 *
 * `___` marks the blank. Each frame carries a `field` and a `slot`, and is only
 * ever paired with an approved synonym pair matching both. The frame's job is
 * to make the required meaning *inevitable* from context: a GRE Sentence
 * Equivalence item is unfair if the sentence would read just as well with a
 * word of the opposite sense, so every frame below contains a clue — a
 * contrast marker, a consequence, or an explicit gloss — that fixes the sense.
 *
 * Written here rather than generated, because this is the one part of the item
 * that cannot be derived from a lexical database.
 */
export const SE_FRAMES = [
  // clarity / obscurity
  { field: 'clarity', slot: 'adj-prose', text: 'Reviewers praised the monograph as unusually ___ , noting that even readers outside the discipline could follow its argument without difficulty.' },
  { field: 'clarity', slot: 'adj-prose', text: 'Where her earlier papers had buried their claims in jargon, this one is admirably ___ , stating each premise in plain terms.' },
  { field: 'clarity', slot: 'adj-person', text: 'Though exhausted after the long flight, she remained entirely ___ , answering the committee\u2019s technical questions without hesitation.' },
  { field: 'obscurity', slot: 'adj-prose', text: 'The treatise is so ___ that even specialists in the field confess to rereading its central chapter several times before grasping the argument.' },
  { field: 'obscurity', slot: 'adj-prose', text: 'Critics complained that the author had made a straightforward thesis needlessly ___ , as though difficulty were itself a mark of depth.' },

  // brevity / verbosity
  { field: 'brevity', slot: 'adj-prose', text: 'His prose is famously ___ : an argument another writer would spread over twenty pages he compresses into three paragraphs.' },
  { field: 'brevity', slot: 'adj-prose', text: 'The report\u2019s conclusions are ___ , stripped of the qualifying clauses that padded earlier drafts.' },
  { field: 'brevity', slot: 'adj-person', text: 'Interviewers found him ___ , his replies so clipped that the conversation repeatedly stalled.' },
  { field: 'verbosity', slot: 'adj-person', text: 'Normally reserved in meetings, he became positively ___ once the subject turned to his own research, holding the floor for the better part of an hour.' },
  { field: 'verbosity', slot: 'adj-person', text: 'Her seatmate proved so ___ that the six-hour journey passed without a single minute of silence.' },

  // complexity / imitation / pretension
  { field: 'complexity', slot: 'adj-prose', text: 'The regulation\u2019s ___ structure defeats the very officials charged with enforcing it, who must consult counsel to interpret their own rules.' },
  { field: 'complexity', slot: 'adj-prose', text: 'What began as a simple proposal grew ___ as each department added its own exceptions and cross-references.' },
  { field: 'imitation', slot: 'adj-prose', text: 'The screenplay recycles every convention of the genre, and its dialogue is so ___ that audiences can recite the lines before the actors deliver them.' },
  { field: 'imitation', slot: 'adj-prose', text: 'Once startling, the metaphor has through decades of overuse become entirely ___ .' },
  { field: 'pretension', slot: 'adj-thing', text: 'The hall\u2019s gilded ceilings and marble columns struck visitors as ___ rather than grand, a display of wealth with no sense of proportion.' },

  // deceit / openness
  { field: 'deceit', slot: 'adj-argument', text: 'The defence rested on a ___ analogy: superficially persuasive, but collapsing the moment the two cases were examined side by side.' },
  { field: 'openness', slot: 'adj-thing', text: 'Her discomfort was ___ to everyone in the room, however carefully she tried to keep her expression neutral.' },

  // stubbornness / changeability
  { field: 'stubbornness', slot: 'adj-person', text: 'Despite a week of negotiation and the mediator\u2019s repeated appeals, the union leadership remained ___ , refusing to move from its original demand.' },
  { field: 'stubbornness', slot: 'adj-person', text: 'He proved ___ on the question of funding, unmoved by either the evidence presented or the pleas of his own staff.' },
  { field: 'changeability', slot: 'adj-person', text: 'The director\u2019s ___ temperament made the shoot exhausting: a scene approved enthusiastically in the morning would be discarded by afternoon.' },
  { field: 'changeability', slot: 'adj-person', text: 'Investors grew wary of a chief executive so ___ that no strategy announced in one quarter survived into the next.' },

  // calm / agitation
  { field: 'calm', slot: 'adj-person', text: 'Even as the figures collapsed and reporters shouted questions, she remained ___ , addressing each in turn without raising her voice.' },
  { field: 'calm', slot: 'adj-person', text: 'Colleagues marvelled at how ___ he was under pressure that reduced more experienced surgeons to visible agitation.' },
  { field: 'calm', slot: 'noun-state', text: 'What the crisis demanded above all was ___ , and she supplied it, making each decision as deliberately as if nothing were at stake.' },
  { field: 'agitation', slot: 'verb-obj-person', text: 'The auditors\u2019 unannounced arrival seemed to ___ the chief accountant, who had been composed until the moment they appeared.' },

  // deference / arrogance
  { field: 'deference', slot: 'adj-person', text: 'His manner toward the board was so ___ that junior staff privately doubted he would ever voice a disagreement.' },
  { field: 'deference', slot: 'adj-person', text: 'The memoir portrays a court of ___ attendants, each competing to flatter a monarch who rewarded praise more readily than counsel.' },
  { field: 'arrogance', slot: 'adj-person', text: 'She dismissed the objection with a ___ wave, as though the questioner were not worth the courtesy of an answer.' },
  { field: 'arrogance', slot: 'adj-person', text: 'Reviewers found the tone of the preface ___ , its author treating rival scholars as beneath serious reply.' },

  // generosity / stinginess
  { field: 'generosity', slot: 'adj-person', text: 'The bequest was extraordinarily ___ : a single donor endowed the library, the laboratory, and twenty years of scholarships.' },
  { field: 'generosity', slot: 'adj-person', text: 'Known in life as ___ , she gave away the greater part of her fortune before her sixtieth birthday.' },
  { field: 'stinginess', slot: 'adj-person', text: 'He was ___ to a fault, heating only one room of a house he could easily have afforded to heat entirely.' },
  { field: 'stinginess', slot: 'adj-person', text: 'The firm\u2019s ___ approach to research spending left it without a single new product for a decade.' },

  // honesty
  { field: 'honesty', slot: 'adj-person', text: 'Asked whether the project would meet its deadline, he was unusually ___ , telling the board plainly that it would not.' },
  { field: 'honesty', slot: 'adj-person', text: 'Her assessment of her own early work is strikingly ___ , dwelling on its failures rather than excusing them.' },

  // boldness / recklessness / prudence
  { field: 'boldness', slot: 'adj-person', text: 'The expedition\u2019s ___ leader pressed on across the ice field after two of his rivals had turned back.' },
  { field: 'boldness', slot: 'adj-person', text: 'It was a ___ move to challenge the incumbent at the height of her popularity, and few expected it to succeed.' },
  { field: 'recklessness', slot: 'adj-person', text: 'Committing the entire budget to a single untested supplier was ___ , and the collapse that followed surprised no one.' },
  { field: 'prudence', slot: 'adj-person', text: 'A more ___ investor would have asked what the returns depended on before transferring the funds.' },

  // harshness / mildness
  { field: 'harshness', slot: 'adj-thing', text: 'Life at the monastery was deliberately ___ : stone cells, no heating, and a diet unchanged since the twelfth century.' },
  { field: 'harshness', slot: 'adj-person', text: 'He led a notably ___ existence, renouncing comfort of every kind as a distraction from his work.' },
  { field: 'mildness', slot: 'adj-person', text: 'The new magistrate proved far more ___ than her predecessor, who had imposed the maximum sentence as a matter of routine.' },

  // enthusiasm / insight
  { field: 'enthusiasm', slot: 'adj-person', text: 'An ___ collector, he spent four decades and most of his income assembling the manuscripts now held by the museum.' },
  { field: 'enthusiasm', slot: 'adj-person', text: 'Her support for the reform was ___ , and she argued for it in every forum that would have her.' },
  { field: 'insight', slot: 'adj-person', text: 'A ___ reader of character, he could tell within minutes of meeting someone where their real interests lay.' },

  // concealment
  { field: 'concealment', slot: 'adj-action', text: 'The negotiations were kept ___ , conducted in a neutral city under assumed names so that neither government need admit they were taking place.' },
  { field: 'concealment', slot: 'adj-action', text: 'A ___ glance toward the door betrayed how badly he wanted the meeting to end.' },

  // transience / permanence
  { field: 'transience', slot: 'adj-time', text: 'Fame of that kind is ___ ; the singer was forgotten within two years of the hit that made her name.' },
  { field: 'transience', slot: 'adj-time', text: 'The improvement proved ___ , lasting only until the subsidy expired.' },
  { field: 'permanence', slot: 'adj-time', text: 'Her influence on the field has been ___ , still visible in textbooks written half a century after her death.' },

  // praise / criticism
  { field: 'praise', slot: 'verb-obj-person', text: 'Successive biographers have continued to ___ the reformer, crediting him with victories his own letters show he opposed.' },
  { field: 'praise', slot: 'verb-obj-person', text: 'Students came to ___ their old teacher so completely that they would hear no criticism of her methods.' },
  { field: 'criticism', slot: 'verb-obj-person', text: 'The editorial went on to ___ the minister for a delay that, on the paper\u2019s own evidence, had been outside his control.' },

  // obstruction / support / weakening
  { field: 'obstruction', slot: 'verb-obj-thing', text: 'Successive procedural objections served only to ___ the inquiry, which took four years to produce a report drafted in six weeks.' },
  { field: 'obstruction', slot: 'verb-obj-thing', text: 'Poor rail links continue to ___ development in the region, whatever incentives are offered to investors.' },
  { field: 'support', slot: 'verb-obj-claim', text: 'The newly discovered ledgers ___ the account given by the defendant, which until then had rested on his testimony alone.' },
  { field: 'weakening', slot: 'verb-obj-thing', text: 'Years of underfunding had done much to ___ an inspection regime that once commanded genuine respect.' },

  // scarcity / discord
  { field: 'scarcity', slot: 'noun-quantity', text: 'The study was hampered by a ___ of reliable records, most of the archive having been destroyed in the fire.' },
  { field: 'discord', slot: 'noun-state', text: 'What the founders had imagined as a council of allies dissolved within a year into open ___ .' },
];

export const framesFor = (field, slot) =>
  SE_FRAMES.filter((f) => f.field === field && f.slot === slot);
