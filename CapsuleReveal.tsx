import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';

/**
 * M6.1.1 — smoother physical keepsake opening.
 * Closed upright case -> tip onto its side -> remove brass lid -> pull out
 * the graphite roll -> unroll into the live (editable) memory board.
 * No storage, map, or photo data is changed by this component.
 */
type Phase = 'closed' | 'tilting' | 'unlatching' | 'extracting' | 'unfurling' | 'open';

// Shorter, slightly overlapping beats so the reveal feels continuous.
const CUES = { unlatching: 520, extracting: 980, unfurling: 1460, open: 2360 } as const;
const SEEN_PREFIX = 'campus-capsule.time-capsule-opened.m6-1:';

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function seenFor(identityKey: string) {
  try { return window.localStorage.getItem(SEEN_PREFIX + identityKey) === 'yes'; }
  catch { return false; }
}
function rememberOpened(identityKey: string) {
  try { window.localStorage.setItem(SEEN_PREFIX + identityKey, 'yes'); }
  catch { /* storage may be blocked; animation still works */ }
}

export default function CapsuleReveal({ children, identityKey }: { children: ReactNode; identityKey: string }) {
  const initiallyOpen = reducedMotion() || seenFor(identityKey);
  const [phase, setPhase] = useState<Phase>(() => initiallyOpen ? 'open' : 'closed');
  const [replayAvailable, setReplayAvailable] = useState(initiallyOpen);
  const rootRef = useRef<HTMLDivElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  const clear = useCallback(() => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  useEffect(() => () => clear(), [clear]);
  useEffect(() => {
    rootRef.current?.closest('.capsule-screen')?.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      if (media.matches) {
        clear();
        rememberOpened(identityKey);
        setPhase('open');
        setReplayAvailable(true);
      }
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [clear, identityKey]);

  const startOpening = useCallback(() => {
    if (phase !== 'closed') return;
    clear();
    if (reducedMotion()) {
      rememberOpened(identityKey);
      setPhase('open');
      setReplayAvailable(true);
      return;
    }
    setPhase('tilting');
    timers.current = [
      window.setTimeout(() => setPhase('unlatching'), CUES.unlatching),
      window.setTimeout(() => setPhase('extracting'), CUES.extracting),
      window.setTimeout(() => setPhase('unfurling'), CUES.unfurling),
      window.setTimeout(() => {
        setPhase('open');
        setReplayAvailable(true);
        rememberOpened(identityKey);
      }, CUES.open),
    ];
  }, [clear, identityKey, phase]);

  const replay = () => {
    clear();
    rootRef.current?.closest('.capsule-screen')?.scrollTo({ top: 0, behavior: 'instant' });
    setPhase('closed');
    setReplayAvailable(false);
    window.setTimeout(() => openButtonRef.current?.focus(), 0);
  };

  const open = phase === 'open';
  const midAnimation = phase !== 'closed' && !open;
  return <div ref={rootRef} className={`cc-b cc-m61 cc-m61--${phase}`}>
    <div className="cc-b__stage">
      <div className="cc-m61__theatre" aria-hidden="true">
        <div className="cc-m61__surface-shadow" />
        <div className="cc-m61__keepsake">
          <div className="cc-m61__canister">
            <div className="cc-m61__case-seam" />
            <span className="cc-m61__case-engraving">Campus<br />Capsule<span className="cc-m61__case-mark">✳</span></span>
            <div className="cc-m61__base-band" />
            <div className="cc-m61__base-foot" />
            <div className="cc-m61__top-band" />
            <div className="cc-m61__mouth" />
            <div className="cc-m61__lid">
              <div className="cc-m61__lid-face" />
              <div className="cc-m61__lid-latch" />
            </div>
          </div>
          <div className="cc-m61__extract">
            <div className="cc-m61__roll-body" />
            <div className="cc-m61__roll-end" />
          </div>
        </div>
      </div>
      <button
        ref={openButtonRef}
        type="button"
        className="cc-m61__open"
        onClick={startOpening}
        tabIndex={phase === 'closed' ? 0 : -1}
        disabled={phase !== 'closed'}
        aria-hidden={phase !== 'closed'}
      >
        Open my capsule <ArrowRight size={17} aria-hidden="true" />
      </button>
      <span className="cc-m61__sr-only" role="status" aria-live="polite">
        {phase === 'closed' ? 'Your time capsule is closed. Press Open my capsule to reveal your memories.'
          : open ? 'Your time capsule is open.' : 'Opening your time capsule.'}
      </span>
      <div className="cc-b__object">
        <div className="cc-m61__roll-rail" aria-hidden="true"><div className="cc-m61__roll-spiral" /></div>
        <div className="cc-b__unroll">
          <div className="cc-b__board">
            <div className="cc-b__trim" aria-hidden="true" />
            <div className="cc-b__rivet cc-b__rivet--tl" aria-hidden="true" />
            <div className="cc-b__rivet cc-b__rivet--tr" aria-hidden="true" />
            <div className="cc-b__rivet cc-b__rivet--bl" aria-hidden="true" />
            <div className="cc-b__rivet cc-b__rivet--br" aria-hidden="true" />
            <div className="cc-b__contents" aria-hidden={!open} inert={!open}>{children}</div>
          </div>
        </div>
      </div>
    </div>
    {replayAvailable && !reducedMotion() && <button type="button" className="cc-b__replay" onClick={replay}
      aria-label="Return to the closed time capsule">
      <RotateCcw size={14} /> Replay opening
    </button>}
    {midAnimation ? <div className="cc-m61__busy-blocker" aria-hidden="true" /> : null}
  </div>;
}
