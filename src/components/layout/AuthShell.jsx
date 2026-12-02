import { useRef } from 'react';
import { useEnter } from '../../hooks/useMotion.js';

/** Shared frame for Login, Sign up and Reset password: a charcoal panel with the kintsugi seam beside a ceramic-edged form. */
export default function AuthShell({ kicker, title, children, aside, wide = false }) {
  const left = useRef(null);
  const right = useRef(null);
  useEnter(left, { x: -40, opacity: 0, duration: 0.6 });
  useEnter(right, { x: 40, opacity: 0, duration: 0.6 });
  return (
    <div className={`mx-auto grid items-stretch gap-0 ${wide ? 'max-w-[1100px]' : 'max-w-[1000px]'} md:grid-cols-[5fr_7fr]`}>
      <aside ref={left} className="crackle flex flex-col justify-between gap-10 bg-charcoal p-8 text-cream md:p-10">
        <div>
          <p className="hand font-display text-2xl text-gold">{kicker}</p>
          <h1 className="mt-3 max-w-[12ch] font-display text-[clamp(2.4rem,4.6vw,3.6rem)] leading-[0.98] font-bold">{title}</h1>
          <span className="gold-line mt-6 block w-40" aria-hidden="true" />
        </div>
        {aside}
      </aside>
      <section ref={right} className="wabi-edge bg-surface p-6 md:p-10">
        {children}
      </section>
    </div>
  );
}
