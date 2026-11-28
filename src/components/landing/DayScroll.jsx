import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const STOPS = [
  { time: '08:00', title: 'The shift begins', text: 'The doctor opens the day and your queue goes live. Until then your number simply waits for you.', note: 'queue opens' },
  { time: '09:10', title: 'Five patients away', text: 'We message you by email and WhatsApp. This is your cue to leave home, or to finish your tea.', note: 'the alert' },
  { time: '09:40', title: 'Check in at reception', text: 'Show your number. Reception marks you as arrived and you take a seat near the consultation room.', note: 'a quick hello' },
  { time: '09:55', title: 'Your number is called', text: 'The doctor calls numbers in order. The board and your phone show who is in, and who is next.', note: 'A-007' },
  { time: '10:30', title: 'Invoice in your pocket', text: 'Payment was settled when you booked, so there is no counter to queue at. The invoice is already in your account.', note: 'nothing left to pay' },
];

/** Horizontal scroll: on desktop the section pins and vertical scrolling slides the day sideways.
 *  On phones, or with reduced motion, it is a plain swipeable row with scroll-snap. */
export default function DayScroll() {
  const section = useRef(null);
  const view = useRef(null);
  const track = useRef(null);
  const bar = useRef(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const v = view.current;
      v.style.overflow = 'hidden';
      const dist = () => Math.max(0, track.current.scrollWidth - v.clientWidth);
      const tween = gsap.to(track.current, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: { trigger: section.current, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      gsap.fromTo(bar.current, { scaleX: 0 }, { scaleX: 1, ease: 'none', transformOrigin: '0 50%', scrollTrigger: { trigger: section.current, start: 'top top', end: () => `+=${dist()}`, scrub: 0.6, invalidateOnRefresh: true } });
      // Each stop lifts slightly as it crosses the middle of the screen.
      gsap.utils.toArray('[data-stop]').forEach((el) => {
        gsap.fromTo(el, { y: 28, opacity: 0.45 }, { y: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, containerAnimation: tween, start: 'left 90%', end: 'left 55%', scrub: true } });
      });
      return () => {
        v.style.overflow = '';
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={section} id="day" className="bg-cream" aria-labelledby="day-h">
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-[1280px] flex-col justify-center gap-8 px-6 pt-[calc(clamp(3rem,6vw,5rem)+3.5rem)] pb-[clamp(3rem,6vw,5rem)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="day-h" className="max-w-[18ch] font-display text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[1.02]">One visit, from the first alert to the invoice</h2>
          <p className="hand font-display text-2xl text-clay">scroll sideways</p>
        </div>
        <div className="relative h-1 bg-line" aria-hidden="true">
          <div ref={bar} className="absolute inset-0 origin-left bg-gold" />
        </div>
        <div ref={view} tabIndex={0} aria-label="Timeline of a visit, scrollable sideways" className="-mx-6 overflow-x-auto overflow-y-hidden px-6 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [scroll-snap-type:x_mandatory] outline-none focus-visible:outline-2 focus-visible:outline-accent md:mx-0 md:px-0">
          <ol ref={track} className="m-0 flex w-max list-none gap-5 p-0 md:gap-8">
            {STOPS.map((s, i) => (
              <li key={s.time} data-stop className={`wabi-edge flex min-h-[20rem] w-[min(82vw,26rem)] shrink-0 snap-start flex-col justify-between bg-surface p-6 md:p-8 ${i % 2 ? 'md:mt-10' : ''}`}>
                <div>
                  <p className="font-display text-6xl leading-none font-bold tabular-nums text-clay">{s.time}</p>
                  <h3 className="mt-5 font-display text-3xl leading-tight font-bold">{s.title}</h3>
                  <p className="mt-3 text-lg leading-relaxed">{s.text}</p>
                </div>
                <p className="hand mt-6 font-display text-2xl">
                  {s.note}
                  <span className="gold-line mt-2 block w-1/2" aria-hidden="true" />
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
