import { useEffect, useRef } from 'react';
import gsap from 'gsap';

let el = null;
let tl = null;

/** Page transition: a clay curtain sweeps across, the page swaps while the screen is covered, then the curtain leaves. */
export function transition(swap) {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && !/[?&]motion=on/.test(window.location.search + window.location.hash);
  if (!el || reduced) {
    swap();
    return;
  }
  tl?.kill();
  tl = gsap
    .timeline()
    .set(el, { xPercent: -100, visibility: 'visible' })
    .to(el, { xPercent: 0, duration: 0.38, ease: 'power3.in' })
    .add(swap)
    .to(el, { xPercent: 100, duration: 0.5, ease: 'power3.out', delay: 0.08 })
    .set(el, { visibility: 'hidden' });
}

export default function PageCurtain() {
  const ref = useRef(null);
  useEffect(() => {
    el = ref.current;
    return () => {
      tl?.kill();
      el = null;
    };
  }, []);
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none invisible fixed inset-0 z-[400] grid place-items-center bg-clay">
      <span className="absolute inset-y-0 right-0 w-1.5 bg-gold" />
      <span className="font-display text-5xl font-bold tracking-wide text-cream">MEDIORA</span>
    </div>
  );
}
