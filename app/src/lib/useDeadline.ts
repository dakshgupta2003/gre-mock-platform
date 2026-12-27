import { useEffect, useRef, useState } from 'react';

/**
 * Countdown derived from an absolute deadline.
 *
 * The remaining time is recomputed from Date.now() on every tick rather than
 * decremented from a stored number. A reload, a closed laptop, a paused tab or a
 * stopped interval therefore cannot buy extra time: on return, the deadline has
 * simply passed.
 *
 * performance.now() is sampled alongside the wall clock so that a change to the
 * system clock during a section is visible rather than silent.
 */
export function useDeadline(deadlineAt: number, onExpire: () => void) {
  const [msLeft, setMsLeft] = useState(() => Math.max(0, deadlineAt - Date.now()));
  const [clockSuspect, setClockSuspect] = useState(false);
  const fired = useRef(false);
  const anchor = useRef({ wall: Date.now(), perf: performance.now() });

  useEffect(() => {
    fired.current = false;
    anchor.current = { wall: Date.now(), perf: performance.now() };
  }, [deadlineAt]);

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const left = Math.max(0, deadlineAt - now);
      setMsLeft(left);

      // Wall clock and monotonic clock should advance together. A large
      // divergence means the system time moved, which would otherwise shift the
      // deadline without any sign.
      const wallElapsed = now - anchor.current.wall;
      const perfElapsed = performance.now() - anchor.current.perf;
      if (Math.abs(wallElapsed - perfElapsed) > 5000) setClockSuspect(true);

      if (left === 0 && !fired.current) {
        fired.current = true;
        onExpire();
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [deadlineAt, onExpire]);

  return { msLeft, clockSuspect };
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
