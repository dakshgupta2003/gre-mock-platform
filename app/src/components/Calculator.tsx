import { useState } from 'react';

/**
 * On-screen calculator, available in the Quantitative sections only, as on the
 * real test. Deliberately basic: four functions, square root, and a memory
 * register. Nothing the real one does not have.
 */
export function Calculator({ onClose }: { onClose: () => void }) {
  const [display, setDisplay] = useState('0');
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);
  const [memory, setMemory] = useState(0);

  const digits = (d: string) => {
    if (fresh) { setDisplay(d === '.' ? '0.' : d); setFresh(false); return; }
    if (d === '.' && display.includes('.')) return;
    setDisplay(display === '0' && d !== '.' ? d : display + d);
  };

  const apply = (a: number, b: number, o: string) => {
    switch (o) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return b === 0 ? NaN : a / b;
      default: return b;
    }
  };

  const setOperator = (o: string) => {
    const cur = Number(display);
    if (acc !== null && op && !fresh) {
      const r = apply(acc, cur, op);
      setAcc(r);
      setDisplay(Number.isFinite(r) ? String(r) : 'Error');
    } else setAcc(cur);
    setOp(o);
    setFresh(true);
  };

  const equals = () => {
    if (acc === null || !op) return;
    const r = apply(acc, Number(display), op);
    setDisplay(Number.isFinite(r) ? String(r) : 'Error');
    setAcc(null); setOp(null); setFresh(true);
  };

  const btn = 'border border-neutral-400 bg-white hover:bg-neutral-100 py-2 text-sm';

  return (
    <div className="fixed right-6 top-24 z-40 w-56 rounded border border-neutral-500 bg-neutral-200 p-2 shadow-lg">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-700">Calculator</span>
        <button onClick={onClose} className="px-2 text-xs text-neutral-700 hover:underline" aria-label="Close calculator">close</button>
      </div>
      <div className="mb-2 overflow-hidden text-ellipsis border border-neutral-400 bg-white px-2 py-1 text-right font-mono text-lg">
        {display}
      </div>
      <div className="grid grid-cols-4 gap-1">
        <button className={btn} onClick={() => setMemory(Number(display))}>MS</button>
        <button className={btn} onClick={() => { setDisplay(String(memory)); setFresh(false); }}>MR</button>
        <button className={btn} onClick={() => setMemory(0)}>MC</button>
        <button className={btn} onClick={() => { setDisplay('0'); setAcc(null); setOp(null); setFresh(true); }}>C</button>

        {['7', '8', '9'].map((d) => <button key={d} className={btn} onClick={() => digits(d)}>{d}</button>)}
        <button className={btn} onClick={() => setOperator('/')}>&divide;</button>

        {['4', '5', '6'].map((d) => <button key={d} className={btn} onClick={() => digits(d)}>{d}</button>)}
        <button className={btn} onClick={() => setOperator('*')}>&times;</button>

        {['1', '2', '3'].map((d) => <button key={d} className={btn} onClick={() => digits(d)}>{d}</button>)}
        <button className={btn} onClick={() => setOperator('-')}>&minus;</button>

        <button className={btn} onClick={() => digits('0')}>0</button>
        <button className={btn} onClick={() => digits('.')}>.</button>
        <button className={btn} onClick={() => { const n = Number(display); setDisplay(n < 0 ? String(-n) : String(-n)); }}>&plusmn;</button>
        <button className={btn} onClick={() => setOperator('+')}>+</button>

        <button className={`${btn} col-span-2`} onClick={() => {
          const n = Number(display);
          setDisplay(n < 0 ? 'Error' : String(Math.sqrt(n)));
          setFresh(true);
        }}>&radic;</button>
        <button className={`${btn} col-span-2 bg-neutral-300`} onClick={equals}>=</button>
      </div>
    </div>
  );
}
