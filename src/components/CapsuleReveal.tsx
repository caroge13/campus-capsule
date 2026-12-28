import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BookHeart, ArrowDown } from 'lucide-react';

/**
 * M5.5: One shared piece of material is both the rolled capsule skin and the
 * magnetic memory board. The painted outer face retracts into a rolled top lip
 * while the backing expands downward; memory content belongs to that same DOM
 * surface, rather than appearing as a replacement page.
 *
 * No WebGL, external animation files, or new dependencies required.
 */
type Phase = 'closed' | 'unlatching' | 'unfurling' | 'open';
const FULL_MOTION = { unlatch: 140, unfurl: 610, open: 1900 } as const;
const QUICK_MOTION = { unlatch: 25, unfurl: 75, open: 430 } as const;
const SESSION_KEY = 'campus-capsule.capsule-opening-this-session.v1';
type OpeningMode = 'full' | 'quick' | 'none';

function initialOpeningMode(): OpeningMode {
  if (shouldReduceMotion()) return 'none';
  try {
    return sessionStorage.getItem(SESSION_KEY) === 'seen' ? 'quick' : 'full';
  } catch { return 'full'; }
}

function shouldReduceMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function CapsuleReveal({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<OpeningMode>(initialOpeningMode);
  const [replayKey, setReplayKey] = useState(0);
  const [phase, setPhase] = useState<Phase>(() => shouldReduceMotion() ? 'open' : 'closed');
  const timers = useRef<number[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const clearTimers = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const finish = useCallback(() => {
    clearTimers();
    setPhase('open');
  }, [clearTimers]);

  useEffect(() => {
    if (mode !== 'full') return;
    try { sessionStorage.setItem(SESSION_KEY, 'seen'); }
    catch { /* Optional, session-only preference. */ }
  }, [mode]);

  useEffect(() => {
    // Re-entering the tab should reveal the actual capsule, not an off-screen
    // animation at the previous scrapbook scroll position.
    const scroller = root.current?.closest('.capsule-screen');
    if (scroller) scroller.scrollTop = 0;
  }, []);

  useEffect(() => {
    if (mode === 'none' || shouldReduceMotion()) { setPhase('open'); return; }
    setPhase('closed');
    const times = mode === 'quick' ? QUICK_MOTION : FULL_MOTION;
    timers.current = [
      window.setTimeout(() => setPhase('unlatching'), times.unlatch),
      window.setTimeout(() => setPhase('unfurling'), times.unfurl),
      window.setTimeout(() => setPhase('open'), times.open),
    ];
    return clearTimers;
  }, [clearTimers, mode, replayKey]);

  const replay = () => {
    const scroller = root.current?.closest('.capsule-screen');
    if (scroller) scroller.scrollTop = 0;
    clearTimers();
    setMode('full');
    setReplayKey(value => value + 1);
  };

  return (
    <div ref={root} className={`cc-magnetic cc-magnetic--${phase}${mode === 'quick' ? ' cc-magnetic--quick' : ''}`}>
      <div className="cc-magnetic__scene">
        {/* A single element expands from the barrel into the memory board. */}
        <div className="cc-magnetic__sheet">
          <div className="cc-magnetic__metal-grain" aria-hidden="true" />
          <div className="cc-magnetic__painted" aria-hidden="true">
            <div className="cc-magnetic__rim cc-magnetic__rim--left" />
            <div className="cc-magnetic__rim cc-magnetic__rim--right" />
            {/* Minimal enamel surface; decorative engravings removed for M5.6A. */}
            <div className="cc-magnetic__brand">
              <span className="cc-magnetic__brand-icon"><BookHeart size={29} strokeWidth={1.65} /></span>
              <span className="cc-magnetic__brand-type">Campus Capsule</span>
              <small>WESTERN · THE YEARS WE KEPT</small>
            </div>
            <span className="cc-magnetic__curl-line" />
          </div>
          <div className="cc-magnetic__lid cc-magnetic__lid--left" aria-hidden="true"><span className="cc-magnetic__lid-center" /><span className="cc-magnetic__lid-glint" /></div>
          <div className="cc-magnetic__lid cc-magnetic__lid--right" aria-hidden="true"><span className="cc-magnetic__lid-center" /><span className="cc-magnetic__lid-glint" /></div>
          <div className="cc-magnetic__rivet cc-magnetic__rivet--tl" aria-hidden="true" />
          <div className="cc-magnetic__rivet cc-magnetic__rivet--tr" aria-hidden="true" />
          <div className="cc-magnetic__rivet cc-magnetic__rivet--bl" aria-hidden="true" />
          <div className="cc-magnetic__rivet cc-magnetic__rivet--br" aria-hidden="true" />
          <div className="cc-magnetic__inner" aria-hidden={phase !== 'open'} inert={phase !== 'open'}>
            <div className="cc-magnetic__contents">{children}</div>
          </div>
        </div>
      </div>
      {phase === 'open' && mode !== 'none' && <button className="cc-magnetic__replay" type="button" onClick={replay} aria-label="Replay capsule opening">Replay opening ↺</button>}
      {phase !== 'open' && (
        <div className="cc-magnetic__opening-actions">
          <span aria-hidden="true" className="cc-magnetic__opening-note"><ArrowDown size={15} /> opening your memories</span>
          <button type="button" className="cc-magnetic__skip" onClick={finish}>Skip animation</button>
        </div>
      )}
    </div>
  );
}
