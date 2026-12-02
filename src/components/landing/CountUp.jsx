import { useEffect, useRef, useState } from 'react';
import { animate, inView } from 'motion';
import { usePrefersReducedMotion } from '../../hooks/useMotion.js';

/** Counts from 0 to `to` once, when it scrolls into view. Shows the final number at once without motion. */
export default function CountUp({ to, className = '' }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [v, setV] = useState(reduced ? to : 0);
  useEffect(() => {
    if (reduced) {
      setV(to);
      return undefined;
    }
    let ctl;
    const stop = inView(ref.current, () => {
      ctl = animate(0, to, { duration: 1.1, ease: [0.22, 1, 0.36, 1], onUpdate: (n) => setV(Math.round(n)) });
    }, { amount: 0.6 });
    return () => {
      stop?.();
      ctl?.stop?.();
    };
  }, [to, reduced]);
  return <span ref={ref} className={`tabular-nums ${className}`}>{v}</span>;
}
