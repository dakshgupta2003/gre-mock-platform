/**
 * CLI for the Sentence Equivalence generator.
 *
 * Kept separate from generate-se.mjs so that the generator itself imports
 * nothing from node: the app bundles it for the browser, where `node:url` is not
 * available and a CLI block would break the build.
 *
 * Usage: node cli-se.mjs [--count 10]
 */
import { loadLexiconFromDisk } from './lexicon.mjs';
import { generateSentenceEquivalence, verifySentenceEquivalence } from './generate-se.mjs';

await loadLexiconFromDisk();

  const argv = process.argv.slice(2);
  const argOf = (f, d) => { const i = argv.indexOf(f); return i === -1 ? d : argv[i + 1]; };
  const count = Number(argOf('--count', 10));
  let bad = 0;
  for (let i = 0; i < count; i++) {
    const item = generateSentenceEquivalence({ seed: `demo-${i}` });
    const errs = verifySentenceEquivalence(item);
    if (errs.length) { bad++; console.log('FAIL', errs.join('; ')); continue; }
    const text = item.stemHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace('Select the two answer choices that, when used to complete the sentence, fit the meaning of the sentence as a whole and produce completed sentences that are alike in meaning.', '').trim();
    console.log(`\n${i + 1}. ${text}`);
    console.log('   ' + item.choices.map((c) => `${c.id}) ${c.html}`).join('   '));
    console.log(`   KEY: ${item.answer.correct.join(', ')}  [${item._derived.keyWords.join(' = ')}]`);
  }
  console.log(`\n${count - bad}/${count} valid`);
