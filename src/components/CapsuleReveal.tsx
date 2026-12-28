import { useEffect, useState, type ReactNode } from 'react';
import { BookHeart } from 'lucide-react';

type Phase = 'closed' | 'opening' | 'unfolded';
/** Re-mounted each time the Time Capsule tab is entered.
 * The parchment is a single element which expands from the capsule body
 * into the vertically scrolling memory surface; lids move to either side.
 */
export default function CapsuleReveal({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'unfolded' : 'closed');
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const opening = window.setTimeout(() => setPhase('opening'), 130);
    const finish = window.setTimeout(() => setPhase('unfolded'), 1120);
    return () => { window.clearTimeout(opening); window.clearTimeout(finish); };
  }, []);
  return <div className={`cc-capsule-reveal cc-capsule-reveal--${phase}`}>
    <div className="cc-capsule-art" aria-hidden="true">
      <span className="cc-cylinder-end cc-cylinder-end--left"><i /></span>
      <span className="cc-cylinder-body"><span className="cc-cylinder-shine" /><span className="cc-cylinder-wordmark"><BookHeart size={24} /> campus capsule</span></span>
      <span className="cc-cylinder-end cc-cylinder-end--right"><i /></span>
    </div>
    <div className="cc-scroll-paper" aria-hidden={phase === 'closed'}>
      <div className="cc-scroll-roller cc-scroll-roller--top" aria-hidden="true" />
      <div className="cc-scroll-interior">{children}</div>
      <div className="cc-scroll-roller cc-scroll-roller--bottom" aria-hidden="true" />
    </div>
    {phase !== 'unfolded' && <button className="cc-skip-open" onClick={() => setPhase('unfolded')}>Skip opening</button>}
  </div>;
}
