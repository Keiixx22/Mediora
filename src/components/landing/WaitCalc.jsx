import { useEffect, useRef, useState } from 'react';
import { animate } from 'motion';
import Core from '../../lib/core.js';
import { usePrefersReducedMotion } from '../../hooks/useMotion.js';

const MAX = 20;
const clock = (min) =>
  new Date(Date.now() + min * 60000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Jakarta' }).replace('.', ':');

/** The live thing: wait = patients ahead x minutes per patient, the same formula the real queue uses.
 *  Dragging the slider fills the track, springs the queue dots, counts the wait up or down and shows the time you would be called. */
export default function WaitCalc() {
  const reduced = usePrefersReducedMotion();
  const docs = Core.listDoctors();
  const [doc, setDoc] = useState(docs[0]?.id);
  const [ahead, setAhead] = useState(5);
  const d = docs.find((x) => x.id === doc) || docs[0];
  const target = d ? ahead * d.consultMin : 0;

  const [shown, setShown] = useState(target);
  const prev = useRef(target);
  const dots = useRef([]);
  const panel = useRef(null);
  const prevAhead = useRef(ahead);

  // Count the wait toward its new value.
  useEffect(() => {
    if (reduced) {
      setShown(target);
      prev.current = target;
      return undefined;
    }
    const ctl = animate(prev.current, target, { duration: 0.55, ease: [0.22, 1, 0.36, 1], onUpdate: (n) => setShown(Math.round(n)) });
    prev.current = target;
    return () => ctl.stop?.();
  }, [target, reduced]);

  // Spring the dots that just joined or left the queue, and give the panel a small pulse.
  useEffect(() => {
    if (reduced) return;
    const [lo, hi] = [Math.min(prevAhead.current, ahead), Math.max(prevAhead.current, ahead)];
    const joined = ahead > prevAhead.current;
    for (let i = lo; i < hi; i += 1) {
      const el = dots.current[i];
      if (el) animate(el, { scale: joined ? [0.4, 1.35, 1] : [1.3, 0.7, 1], y: joined ? [-6, 0] : [0, 0] }, { duration: 0.45, delay: (i - lo) * 0.02 });
    }
    if (panel.current && prevAhead.current !== ahead) animate(panel.current, { scale: [1, 1.012, 1] }, { duration: 0.3 });
    prevAhead.current = ahead;
  }, [ahead, reduced]);

  if (!d) return null;
  const alert = Core.config().alertThreshold;

  return (
    <div className="wabi-edge grid gap-8 bg-surface p-6 md:grid-cols-[1.1fr_1fr] md:p-10">
      <div>
        <h3 className="font-display text-3xl leading-tight md:text-4xl">How long would you wait?</h3>
        <p className="mt-2 max-w-[40ch] text-lg">Choose a doctor and how many patients are ahead of you. This is the estimate on your ticket.</p>
        <label htmlFor="calc-doc" className="mt-6 block font-semibold">Doctor</label>
        <select id="calc-doc" value={doc} onChange={(e) => setDoc(e.target.value)} className="wabi-edge mt-1 min-h-12 w-full bg-cream px-4 text-lg">
          {docs.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} · {x.consultMin} min each
            </option>
          ))}
        </select>
        <label htmlFor="calc-n" className="mt-5 block font-semibold">
          Patients ahead: <span className="tabular-nums">{ahead}</span>
        </label>
        <input
          id="calc-n"
          type="range"
          min="0"
          max={MAX}
          value={ahead}
          onChange={(e) => setAhead(Number(e.target.value))}
          style={{ '--p': `${(ahead / MAX) * 100}%` }}
          className="calc-range mt-3 w-full cursor-pointer"
        />
        <div className="mt-4 grid grid-cols-10 gap-2" aria-hidden="true">
          {Array.from({ length: MAX }, (_, i) => (
            <span key={i} ref={(el) => (dots.current[i] = el)} style={{ borderRadius: '50%' }} className={`block aspect-square transition-colors duration-300 ${i < ahead ? 'bg-clay' : 'bg-line'}`} />
          ))}
        </div>
      </div>
      <div ref={panel} className="flex flex-col justify-center bg-charcoal p-6 text-cream" role="status" aria-live="polite">
        <p className="hand text-xl text-gold">estimated wait</p>
        <p className="mt-1 font-display text-[clamp(3.2rem,8vw,5.5rem)] leading-none font-bold tabular-nums">{ahead === 0 ? 'You are next' : Core.fmtWait(shown)}</p>
        <p className="mt-4 text-base leading-relaxed">
          {ahead} × {d.consultMin} min with {d.name}.
          <br />
          {ahead <= alert ? 'The alert would already be sent.' : `The alert is sent at ${alert} ahead.`}
        </p>
        <p className="mt-3 text-lg">
          Called around <strong className="font-display text-3xl tabular-nums text-gold">{clock(target)}</strong> WIB
        </p>
        <div className="gold-line mt-5 w-2/3" aria-hidden="true" />
      </div>
    </div>
  );
}
