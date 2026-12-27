/**
 * CLI for the Text Completion generator. Separate from generate-tc.mjs for the
 * same reason as cli-se.mjs: the generator must stay free of node: imports so it
 * can be bundled for the browser.
 *
 * Usage: node cli-tc.mjs [--count 6] [--blanks 2]
 */
import { loadLexiconFromDisk } from './lexicon.mjs';
import { generateTextCompletion, verifyTextCompletion } from './generate-tc.mjs';

await loadLexiconFromDisk();

  const argv = process.argv.slice(2);
  const argOf = (f, d) => { const i = argv.indexOf(f); return i === -1 ? d : argv[i + 1]; };
  const count = Number(argOf('--count', 6));
  const blanks = argv.includes('--blanks') ? Number(argOf('--blanks', 1)) : undefined;
  let bad = 0;
  for (let i = 0; i < count; i++) {
    const item = generateTextCompletion({ seed: `demo-${i}`, blanks });
    const errs = verifyTextCompletion(item);
    if (errs.length) { bad++; console.log('FAIL', errs.join('; ')); continue; }
    const body = item.stemHtml.split('</p><p>')[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    console.log(`\n${i + 1}. [${item.blankCount}-blank] ${body}`);
    item.blanks.forEach((b, j) => {
      console.log(`   ${b.label}: ${b.choices.map((c) => `${c.id}) ${c.html}`).join('  ')}   -> ${item.answer.blanks[j][0]}`);
    });
  }
  console.log(`\n${count - bad}/${count} valid`);
