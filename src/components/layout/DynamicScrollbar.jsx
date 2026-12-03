import { useEffect, useRef } from 'react';

// A custom scrollbar that reacts to the page: the thumb is sized to the content, widens and shows
// the progress while scrolling, rests thin when idle, and shifts from gold to clay as you go down.
// Draggable; clicking the track jumps. Hidden on touch devices (they keep their overlay bar).
export default function DynamicScrollbar() {
  const root = useRef(null);
  const thumb = useRef(null);
  const label = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return undefined;
    const el = root.current;
    const th = thumb.current;
    const lb = label.current;
    const doc = document.documentElement;
    let idle;
    let drag = null;
    let raf = 0;

    const mix = (a, b, t) => Math.round(a + (b - a) * t);
    const update = () => {
      raf = 0;
      const max = doc.scrollHeight - window.innerHeight;
      el.hidden = max <= 4;
      if (max <= 4) return;
      const h = el.clientHeight;
      const size = Math.max(56, (window.innerHeight / doc.scrollHeight) * h);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      th.style.height = `${size}px`;
      th.style.transform = `translateY(${p * (h - size)}px)`;
      // gold #d4af37 -> clay #a0522d
      th.style.backgroundColor = `rgb(${mix(212, 160, p)},${mix(175, 82, p)},${mix(55, 45, p)})`;
      lb.textContent = `${String(Math.round(p * 100)).padStart(2, '0')}%`;
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
    const wake = () => {
      el.dataset.active = 'true';
      clearTimeout(idle);
      idle = setTimeout(() => { if (!drag) el.dataset.active = 'false'; }, 900);
    };
    const onScroll = () => { queue(); wake(); };

    const toScroll = (clientY, grab) => {
      const r = el.getBoundingClientRect();
      const size = th.offsetHeight;
      const t = (clientY - r.top - grab) / (r.height - size);
      window.scrollTo({ top: Math.min(1, Math.max(0, t)) * (doc.scrollHeight - window.innerHeight) });
    };
    const down = (e) => {
      e.preventDefault();
      const tr = th.getBoundingClientRect();
      const onThumb = e.target === th;
      drag = { grab: onThumb ? e.clientY - tr.top : th.offsetHeight / 2 };
      el.dataset.drag = 'true';
      wake();
      if (!onThumb) toScroll(e.clientY, drag.grab);
      el.setPointerCapture(e.pointerId);
    };
    const move = (e) => { if (drag) toScroll(e.clientY, drag.grab); };
    const up = () => { drag = null; el.dataset.drag = 'false'; wake(); };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', queue);
    const ro = new ResizeObserver(queue);
    ro.observe(doc);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    update();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', queue);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
    };
  }, []);

  return (
    <div ref={root} className="dscroll" data-active="false" data-drag="false" aria-hidden="true" hidden>
      <div ref={thumb} className="dscroll-thumb">
        <span ref={label} className="dscroll-label">00%</span>
      </div>
    </div>
  );
}
