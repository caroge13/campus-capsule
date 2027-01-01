import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { createCapsuleMotion, type CapsuleMotionController } from '../lib/capsuleMotion';

/**
 * M6.1.9 — illustrated capsule and one shared roll-to-real-sheet reveal with
 * the actual React scrapbook. Canvas is presentation only; every memory,
 * photo, and action stays in the existing live DOM beneath it.
 */
type Phase = 'closed' | 'opening' | 'open';
const SEEN_PREFIX = 'campus-capsule.time-capsule-opened.m6-1:';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function hasSeen(identityKey: string) {
  try { return localStorage.getItem(SEEN_PREFIX + identityKey) === 'yes'; }
  catch { return false; }
}
function markSeen(identityKey: string) {
  try { localStorage.setItem(SEEN_PREFIX + identityKey, 'yes'); }
  catch { /* decorative animation must never block memories */ }
}

export default function CapsuleReveal({ children, identityKey, memoryCount = 0 }: {
  children: ReactNode;
  identityKey: string;
  memoryCount?: number;
}) {
  const [phase, setPhase] = useState<Phase>(() => hasSeen(identityKey) || prefersReducedMotion() ? 'open' : 'closed');
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const journalRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const edgeRef = useRef<HTMLDivElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const motionRef = useRef<CapsuleMotionController | null>(null);
  const phaseRef = useRef<Phase>(phase);
  phaseRef.current = phase;

  const scrollToTop = useCallback(() => {
    rootRef.current?.closest('.capsule-screen')?.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  useEffect(() => {
    const journal=journalRef.current;
    const root=rootRef.current;
    if (!journal || !root) return;
    // The journal stays absolutely positioned in ALL phases. A measured
    // stage spacer enables ordinary vertical scrolling after opening without
    // switching the journal from absolute to relative on the final frame.
    const updateHeight=()=>{
      root.style.setProperty('--cc-m615-journal-height',`${journal.getBoundingClientRect().height}px`);
    };
    const observer=typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateHeight) : null;
    observer?.observe(journal);
    updateHeight();
    return ()=>observer?.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const viewport = viewportRef.current;
    if (!canvas || !viewport) return;
    const sheet=sheetRef.current;
    const edge=edgeRef.current;
    const board=sheet?.querySelector<HTMLElement>('.cc-b__board');
    const motion = createCapsuleMotion(canvas, viewport, memoryCount, {
      boardElement:board,
      onFrame:(_progress,visiblePx,edgeHeight,edgeOpacity) => {
        if (!sheet || !edge || phaseRef.current !== 'opening') return;
        sheet.style.clipPath=`inset(0 0 calc(100% - ${visiblePx.toFixed(1)}px) 0)`;
        // A soft 14px trailing edge keeps the sheet from looking like a hard
        // rectangular mask while it opens. The exact DOM board stays mounted.
        const fadeFrom=Math.max(0,visiblePx-14).toFixed(1);
        const mask=`linear-gradient(to bottom,#000 0px,#000 ${fadeFrom}px,transparent ${visiblePx.toFixed(1)}px,transparent 100%)`;
        sheet.style.setProperty('mask-image',mask);
        sheet.style.setProperty('-webkit-mask-image',mask);
        edge.style.height=`${edgeHeight.toFixed(2)}px`;
        edge.style.opacity=String(edgeOpacity);
      },
    });
    motionRef.current = motion;
    scrollToTop();
    return () => {
      motion.destroy();
      if (motionRef.current === motion) motionRef.current = null;
    };
    // Mount once per capsule visit; the parent keys by visit/identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      if (!media.matches || phaseRef.current === 'open') return;
      motionRef.current?.seek(1);
      phaseRef.current='open';
      sheetRef.current?.style.removeProperty('clip-path');
      sheetRef.current?.style.removeProperty('mask-image');
      sheetRef.current?.style.removeProperty('-webkit-mask-image');
      edgeRef.current?.style.removeProperty('opacity');
      edgeRef.current?.style.removeProperty('height');
      markSeen(identityKey);
      setPhase('open');
      scrollToTop();
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [identityKey, scrollToTop]);

  const openCapsule = useCallback(() => {
    if (phaseRef.current !== 'closed') return;
    if (prefersReducedMotion()) {
      motionRef.current?.seek(1);
      phaseRef.current='open';
      sheetRef.current?.style.removeProperty('clip-path');
      sheetRef.current?.style.removeProperty('mask-image');
      sheetRef.current?.style.removeProperty('-webkit-mask-image');
      edgeRef.current?.style.removeProperty('opacity');
      edgeRef.current?.style.removeProperty('height');
      markSeen(identityKey);
      setPhase('open');
      return;
    }
    phaseRef.current = 'opening';
    setPhase('opening');
    motionRef.current?.play(() => {
      phaseRef.current='open';
      markSeen(identityKey);
      setPhase('open');
      // Keep the last unfurled frame visible until React commits the open
      // class. Clearing the clip before that commit caused a one-frame flash.
      requestAnimationFrame(() => {
        if (phaseRef.current !== 'open') return;
        sheetRef.current?.style.removeProperty('clip-path');
        sheetRef.current?.style.removeProperty('mask-image');
        sheetRef.current?.style.removeProperty('-webkit-mask-image');
        edgeRef.current?.style.removeProperty('opacity');
        edgeRef.current?.style.removeProperty('height');
      });
      scrollToTop();
    });
  }, [identityKey, scrollToTop]);

  const replay = useCallback(() => {
    // Replay is a reset, NOT another automatic playback.
    scrollToTop();
    phaseRef.current='closed';
    sheetRef.current?.style.removeProperty('clip-path');
    sheetRef.current?.style.removeProperty('mask-image');
    sheetRef.current?.style.removeProperty('-webkit-mask-image');
    edgeRef.current?.style.removeProperty('opacity');
    edgeRef.current?.style.removeProperty('height');
    motionRef.current?.reset();
    setPhase('closed');
    requestAnimationFrame(() => openButtonRef.current?.focus());
  }, [scrollToTop]);

  const open = phase === 'open';
  return <div ref={rootRef} className={`cc-b cc-m615 cc-m615--${phase}`}>
    <div className="cc-m615__stage">
      <div ref={viewportRef} className="cc-m615__scene" aria-hidden="true">
        <canvas ref={canvasRef} className="cc-m615__canvas" />
      </div>
      {phase === 'closed' && <button ref={openButtonRef} className="cc-m615__open"
        type="button" onClick={openCapsule}>
        Open my capsule <ArrowRight size={18} aria-hidden="true" />
      </button>}
      <span className="cc-m615__sr-only" role="status" aria-live="polite">
        {phase === 'closed' ? 'Your time capsule is closed. Press Open my capsule to reveal your memories.'
          : open ? 'Your time capsule is open.' : 'Your time capsule is opening.'}
      </span>
      <div ref={journalRef} className="cc-m615__journal" aria-hidden={!open} inert={!open}>
        <div className="cc-b__object">
          <div ref={edgeRef} className="cc-m615__roll-edge" aria-hidden="true" />
          <div ref={sheetRef} className="cc-m615__sheet">
            <div className="cc-b__unroll">
              <div className="cc-b__board">
              <div className="cc-b__trim" aria-hidden="true" />
              <div className="cc-b__rivet cc-b__rivet--tl" aria-hidden="true" />
              <div className="cc-b__rivet cc-b__rivet--tr" aria-hidden="true" />
              <div className="cc-b__rivet cc-b__rivet--bl" aria-hidden="true" />
              <div className="cc-b__rivet cc-b__rivet--br" aria-hidden="true" />
              <div className="cc-b__contents">{children}</div>
              </div>
            </div>
          </div>
        </div>
        {!prefersReducedMotion() && <button type="button" className="cc-b__replay"
          onClick={replay} aria-label="Return to the closed time capsule">
          <RotateCcw size={14} aria-hidden="true" /> Replay opening
        </button>}
      </div>
    </div>
  </div>;
}
