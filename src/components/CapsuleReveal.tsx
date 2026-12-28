import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

/**
 * M5.6B — The roll and the scrapbook are mechanically one object.
 * The magnetic board is permanently mounted immediately UNDER the top roll:
 * no separate "replacement page" appears when the cylinder disappears.
 * The two engraved lids detach first, then the physical graphite sheet
 * unfurls below the thinning coral roll. All art comes from original SVGs.
 */
type Phase = 'closed' | 'unlatching' | 'unfurling' | 'open';
type OpeningMode = 'full' | 'quick' | 'none';
const FULL = { unlatch: 170, unfurl: 460, open: 1480 } as const;
const QUICK = { unlatch: 80, unfurl: 260, open: 760 } as const;
const SESSION_KEY = 'campus-capsule.capsule-opening-this-session.v1';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function initialMode(): OpeningMode {
  if (prefersReducedMotion()) return 'none';
  try { return sessionStorage.getItem(SESSION_KEY) === 'seen' ? 'quick' : 'full'; }
  catch { return 'full'; }
}
export default function CapsuleReveal({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<OpeningMode>(initialMode);
  const [phase, setPhase] = useState<Phase>(() => prefersReducedMotion() ? 'open' : 'closed');
  const [take, setTake] = useState(0);
  const [instant, setInstant] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const clear = useCallback(() => { timers.current.forEach(window.clearTimeout); timers.current = []; }, []);

  useEffect(() => {
    if (mode === 'full') {
      try { sessionStorage.setItem(SESSION_KEY, 'seen'); } catch { /* best effort */ }
    }
  }, [mode]);
  useEffect(() => {
    rootRef.current?.closest('.capsule-screen')?.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  useEffect(() => {
    clear();
    if (mode === 'none' || prefersReducedMotion()) { setPhase('open'); return; }
    setPhase('closed');
    const at = mode === 'full' ? FULL : QUICK;
    timers.current = [
      window.setTimeout(() => setPhase('unlatching'), at.unlatch),
      window.setTimeout(() => setPhase('unfurling'), at.unfurl),
      window.setTimeout(() => setPhase('open'), at.open),
    ];
    return clear;
  }, [clear, mode, take]);

  function replay() {
    clear();
    rootRef.current?.closest('.capsule-screen')?.scrollTo({ top: 0, behavior: 'instant' });
    // Reset the physical object without rewinding through the open animation.
    setInstant(true);
    setPhase('closed');
    setMode('full');
    setTake(v => v + 1);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => setInstant(false)));
  }
  const open = phase === 'open';
  return <div ref={rootRef} className={`cc-b cc-b--${phase}${mode === 'quick' ? ' cc-b--quick' : ''}${instant ? ' cc-b--instant' : ''}`}>
    <div className="cc-b__stage">
      <div className="cc-b__prelude" aria-hidden="true"><span>PERSONAL ARCHIVE · WESTERN UNIVERSITY</span><i>✳</i><span>SEALED WITH THE GOOD STUFF</span></div>
      <div className="cc-b__object">
        <div className="cc-b__roller" aria-hidden="true">
          <img className="cc-b__barrel" src="/art/real/roller-photo.png" alt="" draggable={false} />
          <img className="cc-b__rolled-lip" src="/art/real/roller-lip-photo.png" alt="" draggable={false} />
          <img className="cc-b__cap cc-b__cap--left" src="/art/brass-cap.svg" alt="" draggable={false} />
          <img className="cc-b__cap cc-b__cap--right" src="/art/brass-cap.svg" alt="" draggable={false} />
        </div>
        <div className="cc-b__unroll">
          <div className="cc-b__board">
            <div className="cc-b__trim" aria-hidden="true" />
            <div className="cc-b__rivet cc-b__rivet--tl" aria-hidden="true" />
            <div className="cc-b__rivet cc-b__rivet--tr" aria-hidden="true" />
            <div className="cc-b__rivet cc-b__rivet--bl" aria-hidden="true" />
            <div className="cc-b__rivet cc-b__rivet--br" aria-hidden="true" />
            <div className="cc-b__contents" aria-hidden={!open} inert={!open}>{children}</div>
            <div className="cc-b__tail" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
    {open && mode !== 'none' && <button type="button" className="cc-b__replay" onClick={replay} aria-label="Replay time capsule opening"><RotateCcw size={14} /> Replay opening</button>}
  </div>;
}
