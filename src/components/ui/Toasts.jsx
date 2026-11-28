import { useRef } from 'react';
import { useEnter } from '../../hooks/useMotion.js';

const TONE = {
  info: 'bg-ink text-bg',
  good: 'bg-good-fg text-surface',
  bad: 'bg-bad-fg text-surface',
  warn: 'bg-warn-fg text-surface',
};

function Toast({ t }) {
  const ref = useRef(null);
  useEnter(ref, { y: 24, opacity: 0, duration: 0.3 });
  return (
    <div ref={ref} className={`pointer-events-auto rounded-full px-5 py-3 font-semibold ${TONE[t.type] || TONE.info}`}>
      {t.message}
    </div>
  );
}

export default function Toasts({ toasts }) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 left-1/2 z-[80] grid w-[min(92vw,460px)] -translate-x-1/2 gap-2"
    >
      {toasts.map((t) => (
        <Toast key={t.id} t={t} />
      ))}
    </div>
  );
}
