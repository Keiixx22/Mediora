import { useEffect, useLayoutEffect, useState } from 'react';
import gsap from 'gsap';

/** True when the visitor asked the OS for less motion. Re-evaluates if the setting changes. */
const forceMotion = () => typeof window !== 'undefined' && /[?&]motion=on/.test(window.location.search + window.location.hash);

export function usePrefersReducedMotion() {
  const q = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  const [v, setV] = useState(!!q?.matches && !forceMotion());
  useEffect(() => {
    if (!q) return undefined;
    const on = () => setV(q.matches && !forceMotion());
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, [q]);
  return v;
}

/** Entrances. Every [data-r] inside root: fade + rise 16px over 420 ms, staggered 80 ms, once, when scrolled into view. */
export function useScrollReveal(root, reduced) {
  useEffect(() => {
    if (reduced || !root.current) return undefined;
    let ctx;
    const cleanups = [];
    let cancelled = false;
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([g, st]) => {
      if (cancelled) return;
      const gsap = g.default;
      gsap.registerPlugin(st.ScrollTrigger);
      ctx = gsap.context(() => {
        gsap.utils.toArray('[data-reveal-group]').forEach((grp) => {
          const items = grp.querySelectorAll('[data-r]');
          if (!items.length) return;
          gsap.from(items, { opacity: 0, y: 16, duration: 0.42, ease: 'power2.out', stagger: 0.08, scrollTrigger: { trigger: grp, start: 'top 85%', once: true } });
        });
        /* Hero on load: text rises in turn, the bowl swings in from the right in 3D.
           The pointer tilt is switched on only once this has finished, so a mouse over the bowl cannot fight the entrance. */
        const hero = root.current.querySelector('[data-hero]');
        const zone = root.current.querySelector('[data-tilt-zone]');
        const tiltBox = root.current.querySelector('[data-tilt]');
        let tiltOn = false;
        if (hero) {
          const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: () => { tiltOn = true; } });
          tl.from(hero.children, { opacity: 0, y: 48, duration: 0.9, stagger: 0.12, clearProps: 'opacity,transform' });
          if (tiltBox) tl.from(tiltBox, { opacity: 0, x: 160, rotationY: 55, transformPerspective: 900, duration: 1.2 }, 0.2);
        } else {
          tiltOn = true;
        }

        /* Hover in 3D: the bowl turns toward the pointer, lifts a little and its notes drift against the turn for depth.
           Positions are measured on the untransformed zone and clamped, so the tilt can never exceed its limits. */
        if (zone && tiltBox && window.matchMedia('(pointer: fine)').matches) {
          const notes = Array.from(tiltBox.querySelectorAll('[data-note]'));
          const rx = gsap.quickTo(tiltBox, 'rotationX', { duration: 0.6, ease: 'power3.out' });
          const ry = gsap.quickTo(tiltBox, 'rotationY', { duration: 0.6, ease: 'power3.out' });
          const sc = gsap.quickTo(tiltBox, 'scale', { duration: 0.5, ease: 'power3.out' });
          const nx = notes.map((n) => gsap.quickTo(n, 'x', { duration: 0.6, ease: 'power3.out' }));
          const ny = notes.map((n) => gsap.quickTo(n, 'y', { duration: 0.6, ease: 'power3.out' }));
          const clamp = (v) => Math.max(-1, Math.min(1, v));
          const move = (e) => {
            if (!tiltOn) return;
            const r = zone.getBoundingClientRect();
            const px = clamp(((e.clientX - r.left) / r.width - 0.5) * 2);
            const py = clamp(((e.clientY - r.top) / r.height - 0.5) * 2);
            ry(px * 18);
            rx(-py * 12);
            sc(1.04);
            nx.forEach((f, i) => { f(-px * (8 + i * 4)); ny[i](-py * (6 + i * 3)); });
          };
          const leave = () => {
            ry(0); rx(0); sc(1);
            nx.forEach((f, i) => { f(0); ny[i](0); });
          };
          zone.addEventListener('pointermove', move);
          zone.addEventListener('pointerleave', leave);
          cleanups.push(() => { zone.removeEventListener('pointermove', move); zone.removeEventListener('pointerleave', leave); });
        }

        /* Sliding: [data-slide="-1"] enters from the left, "1" from the right, once, at 80% of the viewport. */
        gsap.utils.toArray('[data-slide]').forEach((el) => {
          const dir = Number(el.getAttribute('data-slide')) || 1;
          gsap.from(el, { opacity: 0, x: 140 * dir, rotationY: -18 * dir, transformPerspective: 1000, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
        });

        /* Hero bowl: scroll-linked turn and drift (3D), plus a pointer tilt on devices that have a mouse. */
        const art = root.current.querySelector('[data-hero-art]');
        if (art) {
          gsap.to(art, { rotationY: -28, rotationX: 8, y: -50, transformPerspective: 900, ease: 'none', scrollTrigger: { trigger: art, start: 'top 30%', end: 'bottom -20%', scrub: 0.6 } });
        }

        /* Card grids: each card fades in and rises 40px with a slight 3D tilt, 0.12 s apart within a row, as that card reaches 85% of the viewport.
           Cards are triggered one by one (batch), so a card is never left hidden because a distant section trigger measured the wrong position. */
        gsap.utils.toArray('[data-cards]').forEach((box) => {
          const cards = Array.from(box.children);
          if (!cards.length) return;
          gsap.set(cards, { opacity: 0, y: 40, rotationX: -32, transformPerspective: 900, transformOrigin: '50% 100%' });
          st.ScrollTrigger.batch(cards, {
            start: 'top 85%',
            once: true,
            onEnter: (batch) =>
              gsap.to(batch, { opacity: 1, y: 0, rotationX: 0, duration: 0.6, ease: 'power2.out', stagger: 0.12, overwrite: true, clearProps: 'opacity,transform' }),
          });
        });

        /* Positions are measured once fonts and images have settled, so triggers fire where the content really is. */
        const refresh = () => st.ScrollTrigger.refresh();
        document.fonts?.ready.then(refresh);
        window.addEventListener('load', refresh);
        cleanups.push(() => window.removeEventListener('load', refresh));
      }, root);
    });
    return () => {
      cancelled = true;
      cleanups.forEach((f) => f());
      ctx?.revert();
    };
  }, [root, reduced]);
}

const reducedNow = () => typeof window !== 'undefined' && !forceMotion() && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Page transition for the app shell: on each route change the page's blocks rise 16px and fade in 80 ms apart, then table rows 35 ms apart. */
export function usePageMotion(route, skip = false) {
  useEffect(() => {
    if (skip || reducedNow()) return undefined;
    const main = document.getElementById('main');
    if (!main) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(main.children, { opacity: 0, y: 16, duration: 0.42, ease: 'power2.out', stagger: 0.08, clearProps: 'opacity,transform' });
      const rows = Array.from(main.querySelectorAll('tbody tr')).slice(0, 14);
      if (rows.length) gsap.from(rows, { opacity: 0, y: 10, duration: 0.3, ease: 'power2.out', stagger: 0.035, delay: 0.25, clearProps: 'opacity,transform' });
    }, main);
    return () => ctx.revert();
  }, [route, skip]);
}

/** One-off entrance for an element when it mounts (dialogs, toasts). vars are gsap.from vars. */
export function useEnter(ref, vars) {
  useLayoutEffect(() => {
    if (reducedNow() || !ref.current) return undefined;
    const tw = gsap.from(ref.current, { duration: 0.28, ease: 'power2.out', clearProps: 'opacity,transform', ...vars });
    return () => tw.kill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
