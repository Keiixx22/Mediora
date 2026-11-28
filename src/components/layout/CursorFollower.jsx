import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const HOT = 'a, button, [role="tab"], [role="button"], select, label, summary, input[type="range"], input[type="checkbox"], input[type="radio"]';

/** A ring that trails the pointer with a soft lag, and a gold dot that stays on it.
 *  The ring swells over anything clickable and presses in on click. Only on devices with a mouse; the real cursor is kept. */
export default function CursorFollower() {
  const ring = useRef(null);
  const dot = useRef(null);

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches && !/[?&]motion=on/.test(window.location.search + window.location.hash);
    if (reduced) return undefined;
    const r = ring.current;
    const d = dot.current;
    gsap.set([r, d], { xPercent: -50, yPercent: -50, opacity: 0 });
    const rx = gsap.quickTo(r, 'x', { duration: 0.45, ease: 'power3.out' });
    const ry = gsap.quickTo(r, 'y', { duration: 0.45, ease: 'power3.out' });
    const dx = gsap.quickTo(d, 'x', { duration: 0.08, ease: 'none' });
    const dy = gsap.quickTo(d, 'y', { duration: 0.08, ease: 'none' });
    let shown = false;
    const state = (to) => gsap.to(r, { ...to, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });

    const move = (e) => {
      if (!shown) {
        shown = true;
        gsap.set([r, d], { x: e.clientX, y: e.clientY });
        gsap.to([r, d], { opacity: 1, duration: 0.3 });
      }
      rx(e.clientX);
      ry(e.clientY);
      dx(e.clientX);
      dy(e.clientY);
    };
    const over = (e) => {
      const hot = e.target instanceof Element && e.target.closest(HOT);
      state(hot ? { scale: 1.9, backgroundColor: 'rgba(232,196,184,0.35)' } : { scale: 1, backgroundColor: 'rgba(232,196,184,0)' });
    };
    const down = () => state({ scale: 0.7 });
    const up = (e) => over(e);
    const leave = () => { shown = false; gsap.to([r, d], { opacity: 0, duration: 0.2 }); };

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerover', over, { passive: true });
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    document.documentElement.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerover', over);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.documentElement.removeEventListener('pointerleave', leave);
      gsap.killTweensOf([r, d]);
    };
  }, []);

  return (
    <>
      <div ref={ring} aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-[600] size-10 rounded-full border-[1.5px] border-clay opacity-0" style={{ borderRadius: '50%' }} />
      <div ref={dot} aria-hidden="true" className="pointer-events-none fixed top-0 left-0 z-[601] size-1.5 bg-gold opacity-0" style={{ borderRadius: '50%' }} />
    </>
  );
}
