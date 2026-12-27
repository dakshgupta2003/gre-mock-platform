import type { Passage, Question, Response } from '../types';
import { splitSentences } from '../lib/sentences';

/**
 * Renderers for every question type.
 *
 * The real test keeps its chrome plain and puts all the emphasis on the text, so
 * these are styled minimally and deliberately: generous line length for
 * passages, a split pane when a passage is present, and selection controls that
 * match the semantics of the type (radio for one answer, checkbox for several,
 * a text field for numeric entry, a clickable sentence for select-in-passage).
 */

interface Props {
  question: Question;
  passage?: Passage;
  response: Response;
  onChange: (r: Response) => void;
  /** Review mode shows the key and the explanation and disables input. */
  review?: boolean;
}

const Html = ({ html, className }: { html: string; className?: string }) => (
  <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
);

export function QuestionView({ question: q, passage, response, onChange, review }: Props) {
  const body = (
    <div className="qbody max-w-3xl">
      {q.stemHtml ? <Html html={q.stemHtml} className="mb-4 leading-relaxed" /> : null}

      {/* The figure sits between the stem and the answer area, where the real
          test puts it, and is centred rather than stretched: an SVG scaled to
          the full column width would draw a triangle the size of the screen. */}
      {q.figureSvg ? (
        <figure className="mb-5 flex justify-center text-neutral-800">
          <Html html={q.figureSvg} />
        </figure>
      ) : null}

      {q.type === 'quantitative_comparison' ? <QcQuantities q={q} /> : null}

      {q.type === 'text_completion'
        ? <BlankColumns q={q} response={response} onChange={onChange} review={review} />
        : q.type === 'numeric_entry'
          ? <NumericEntry q={q} response={response} onChange={onChange} review={review} />
          : q.subtype === 'select_in_passage'
            ? null
            : <ChoiceList q={q} response={response} onChange={onChange} review={review} />}

      {review ? <Explanation q={q} /> : null}
    </div>
  );

  if (!passage) return body;

  const selectable = q.subtype === 'select_in_passage';
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="passage max-h-[60vh] overflow-y-auto border-r border-neutral-300 pr-6 font-test leading-relaxed">
        {selectable
          ? <SelectablePassage
              passage={passage}
              selected={response.kind === 'sentence' ? response.sentenceIndex : null}
              onPick={(i) => onChange({ kind: 'sentence', sentenceIndex: i })}
              review={review}
              correctIndex={'sentenceIndex' in q.answer ? q.answer.sentenceIndex : null}
            />
          : <p>{passage.text}</p>}
        <p className="mt-4 text-xs text-neutral-500">
          Source: {passage.source.work ?? passage.source.name} &mdash; {passage.source.license}
        </p>
      </div>
      <div>{body}</div>
    </div>
  );
}

function QcQuantities({ q }: { q: Question }) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-4 border-y border-neutral-300 py-4">
      <div>
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">Quantity A</div>
        <Html html={q.quantityA ?? ''} className="text-lg" />
      </div>
      <div>
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">Quantity B</div>
        <Html html={q.quantityB ?? ''} className="text-lg" />
      </div>
    </div>
  );
}

function ChoiceList({ q, response, onChange, review }: {
  q: Question; response: Response; onChange: (r: Response) => void; review?: boolean;
}) {
  if (!q.choices.length) return null;

  const multi = response.kind === 'multi';
  const correctSet = new Set(
    'correct' in q.answer ? (Array.isArray(q.answer.correct) ? q.answer.correct : [q.answer.correct]) : [],
  );

  // Sentence Equivalence asks for exactly two; multi-select RC asks for all that
  // apply. Both are all-or-nothing, so the instruction is worth repeating here.
  const limit = q.type === 'sentence_equivalence' ? 2 : undefined;

  const toggle = (id: string) => {
    if (review) return;
    if (!multi) { onChange({ kind: 'single', choiceId: id }); return; }
    const cur = response.kind === 'multi' ? response.choiceIds : [];
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    if (limit && next.length > limit) return;
    onChange({ kind: 'multi', choiceIds: next });
  };

  const isPicked = (id: string) =>
    response.kind === 'multi' ? response.choiceIds.includes(id)
      : response.kind === 'single' ? response.choiceId === id : false;

  return (
    <ul className="space-y-2">
      {q.choices.map((c) => {
        const picked = isPicked(c.id);
        const right = review && correctSet.has(c.id);
        const wrongPick = review && picked && !correctSet.has(c.id);
        return (
          <li key={c.id}>
            <button
              type="button"
              disabled={review}
              onClick={() => toggle(c.id)}
              className={[
                'flex w-full items-start gap-3 rounded border px-3 py-2 text-left',
                right ? 'border-green-600 bg-green-50'
                  : wrongPick ? 'border-red-500 bg-red-50'
                  : picked ? 'border-blue-600 bg-blue-50'
                  : 'border-neutral-300 bg-white hover:border-neutral-500',
              ].join(' ')}
            >
              <span className={[
                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-xs',
                multi ? 'rounded-sm' : 'rounded-full',
                picked ? 'border-blue-700 bg-blue-600 text-white' : 'border-neutral-400 text-neutral-500',
              ].join(' ')}>{picked ? '\u2713' : c.id}</span>
              <Html html={c.html} className="flex-1" />
            </button>
          </li>
        );
      })}
      {limit ? <li className="pt-1 text-xs text-neutral-500">Select exactly two. Both must be correct; there is no partial credit.</li> : null}
      {multi && !limit ? <li className="pt-1 text-xs text-neutral-500">Select all that apply. Every correct choice is required; there is no partial credit.</li> : null}
    </ul>
  );
}

function BlankColumns({ q, response, onChange, review }: {
  q: Question; response: Response; onChange: (r: Response) => void; review?: boolean;
}) {
  const perBlank = response.kind === 'blanks' ? response.perBlank : [];
  const keys = 'blanks' in q.answer ? q.answer.blanks : [];

  return (
    <div className="flex flex-wrap gap-4">
      {(q.blanks ?? []).map((b, i) => (
        <div key={b.label} className="min-w-[11rem]">
          <div className="mb-1 border-b border-neutral-300 pb-1 text-xs font-semibold uppercase tracking-wide text-neutral-600">
            {b.label}
          </div>
          <ul className="space-y-1">
            {b.choices.map((c) => {
              const picked = perBlank[i] === c.id;
              const right = review && keys[i]?.includes(c.id);
              const wrongPick = review && picked && !keys[i]?.includes(c.id);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    disabled={review}
                    onClick={() => {
                      const next = [...perBlank];
                      next[i] = c.id;
                      onChange({ kind: 'blanks', perBlank: next });
                    }}
                    className={[
                      'w-full rounded border px-2 py-1 text-left text-sm',
                      right ? 'border-green-600 bg-green-50'
                        : wrongPick ? 'border-red-500 bg-red-50'
                        : picked ? 'border-blue-600 bg-blue-50'
                        : 'border-neutral-300 bg-white hover:border-neutral-500',
                    ].join(' ')}
                  >
                    <Html html={c.html} />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {(q.blankCount ?? 1) > 1
        ? <p className="w-full text-xs text-neutral-500">Every blank must be correct; there is no partial credit.</p>
        : null}
    </div>
  );
}

function NumericEntry({ q, response, onChange, review }: {
  q: Question; response: Response; onChange: (r: Response) => void; review?: boolean;
}) {
  const text = response.kind === 'numeric' ? response.text : '';
  const answer = 'value' in q.answer ? q.answer.value : null;
  return (
    <div className="mt-2">
      <label className="block text-sm text-neutral-600" htmlFor="numeric-entry">Your answer</label>
      <input
        id="numeric-entry"
        inputMode="decimal"
        disabled={review}
        value={text}
        onChange={(e) => onChange({ kind: 'numeric', text: e.target.value })}
        className="mt-1 w-44 border border-neutral-400 px-2 py-1 font-mono disabled:bg-neutral-100"
        placeholder="e.g. 42 or 3/4"
      />
      {'unit' in q.answer && q.answer.unit ? <span className="ml-2 text-sm text-neutral-600">{q.answer.unit}</span> : null}
      {review && answer !== null ? (
        <p className="mt-2 text-sm">
          Correct answer: <strong>{answer}</strong>
        </p>
      ) : null}
    </div>
  );
}

function SelectablePassage({ passage, selected, onPick, review, correctIndex }: {
  passage: Passage; selected: number | null; onPick: (i: number) => void;
  review?: boolean; correctIndex: number | null;
}) {
  const sentences = splitSentences(passage.text);
  return (
    <p>
      {sentences.map((s, i) => {
        const isSel = selected === i;
        const isKey = review && correctIndex === i;
        return (
          <span
            key={i}
            role="button"
            tabIndex={review ? -1 : 0}
            onClick={() => !review && onPick(i)}
            onKeyDown={(e) => { if (!review && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick(i); } }}
            className={[
              'cursor-pointer',
              isKey ? 'bg-green-100 underline decoration-green-600'
                : isSel ? 'bg-blue-100' : 'hover:bg-neutral-200',
            ].join(' ')}
          >
            {s}{' '}
          </span>
        );
      })}
    </p>
  );
}

function Explanation({ q }: { q: Question }) {
  return (
    <div className="mt-5 border-t border-neutral-300 pt-4">
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-500">Explanation</div>
      <Html html={q.explanationHtml} className="text-sm leading-relaxed text-neutral-800" />
      {q.attribution ? <p className="mt-2 text-xs text-neutral-500">{q.attribution}</p> : null}
    </div>
  );
}
