import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight, BookHeart, LockKeyhole } from 'lucide-react';
import { accountsConfigured, signInWithGoogle } from '../lib/auth';

type WelcomeScreenProps = {
  onContinue: () => void;
  userEmail?: string | null;
  onGuest: () => Promise<void>;
  initialPage?: 'entry' | 'account';
};

/** A centred archive cover with Google OAuth and local-only guest mode. */
export default function WelcomeScreen({ onContinue, userEmail, onGuest, initialPage = 'entry' }: WelcomeScreenProps) {
  const rootRef = useRef<HTMLElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<number | null>(null);
  const [page, setPage] = useState<'entry' | 'account'>(initialPage);
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const priorOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = priorOverflow;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);
  // The welcome cover should not show a persistent keyboard focus ring just
  // because the app loaded. Keyboard Tab still receives :focus-visible.
  // Focus is deliberately not moved automatically on page changes.

  const enterMap = () => {
    if (leaving) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onContinue(); return; }
    setLeaving(true);
    timerRef.current = window.setTimeout(onContinue, 980);
  };
  const startGoogleSignIn = async () => {
    if (busy || leaving) return;
    setBusy(true); setError('');
    try { await signInWithGoogle(); }
    catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not connect to Google. Please try again.');
      setBusy(false);
    }
  };
  const useGuest = async () => {
    setBusy(true); setError('');
    try { await onGuest(); } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not switch to guest mode.');
      setBusy(false);
    }
  };
  const trapFocus = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab' || leaving) return;
    const controls = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? []);
    if (!controls.length) return;
    const index = controls.indexOf(document.activeElement as HTMLElement);
    if (event.shiftKey && index <= 0) { event.preventDefault(); controls[controls.length - 1].focus(); }
    else if (!event.shiftKey && index === controls.length - 1) { event.preventDefault(); controls[0].focus(); }
  };

  return <section ref={rootRef} className={`cc-welcome ${leaving ? 'cc-welcome--leaving' : ''}`}
    role="dialog" aria-modal="true" aria-labelledby="cc-welcome-title" onKeyDown={trapFocus}>
    <div className="cc-welcome__sheet">
      <div className="cc-welcome__paper">
        <div className="cc-welcome__content">
          <div className="cc-welcome__mark" aria-hidden="true"><BookHeart size={24} strokeWidth={1.65} /></div>
          <p className="cc-welcome__kicker">WESTERN UNIVERSITY · A PERSONAL ARCHIVE</p>
          {page === 'entry' ? <>
            <div className="cc-welcome__mini-art" aria-hidden="true"><CampusPostcardArt /></div>
            <h1 id="cc-welcome-title">Campus <em>Capsule.</em></h1>
            <p className="cc-welcome__description">A little place for the moments that make campus yours.</p>
            <div className="cc-welcome__actions">
              <button ref={primaryRef} type="button" className="cc-welcome__primary" onClick={enterMap} disabled={leaving || busy}>
                {userEmail ? 'Continue to my map' : 'Continue as guest'} <ArrowRight size={17} aria-hidden="true" />
              </button>
              {userEmail ? <button type="button" className="cc-welcome__secondary" onClick={() => void useGuest()} disabled={leaving || busy}>Use guest mode instead</button>
                : <button type="button" className="cc-welcome__secondary" onClick={() => setPage('account')} disabled={leaving}><LockKeyhole size={16} aria-hidden="true" /> Sign in with Google</button>}
            </div>
            <p className="cc-welcome__footnote">{userEmail ? `Signed in as ${userEmail}. Your private archive syncs when connected.` : 'As a guest, memories stay in this browser only—not between devices. Export a backup from your Time Capsule.'}</p>
          </> : <>
            <div className="cc-welcome__account-icon" aria-hidden="true"><LockKeyhole size={33} strokeWidth={1.35} /></div>
            <h1 id="cc-welcome-title" className="cc-welcome__account-title">Keep your moments close.</h1>
            {accountsConfigured ? <>
              <p className="cc-welcome__description">Sign in with Google to keep your memories safe and synced across devices.</p>
              <button className="cc-welcome__google" type="button" onClick={() => void startGoogleSignIn()} disabled={busy}>
                <GoogleMark /> {busy ? 'Connecting to Google…' : 'Continue with Google'}
              </button>
              <p className="cc-welcome__footnote">Your private archive stays in Campus Capsule. We only use your Google account to sign you in.</p>
            </> : <p className="cc-welcome__description">Sign-in isn't enabled on this deployment yet. Continue as a guest until cloud storage is connected.</p>}
            {error && <p className="cc-welcome__error" role="alert">{error}</p>}
            <div className="cc-welcome__actions cc-welcome__actions--account">
              <button ref={primaryRef} className="cc-welcome__secondary" type="button" onClick={() => {setPage('entry');setError('');}} disabled={busy}><ArrowLeft size={16}/> Back</button>
              <button className="cc-welcome__quiet" type="button" onClick={enterMap} disabled={busy || leaving}>Continue as guest</button>
            </div>
          </>}
        </div>
      </div>
    </div>
    <div className="cc-welcome__fold" aria-hidden="true" />
  </section>;
}

/** Small recognizable Google G; icon is decorative, button has readable text. */
function GoogleMark() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" focusable="false">
    <path fill="#4285F4" d="M21.6 12.23c0-.7-.06-1.38-.18-2.03H12v3.85h5.39a4.61 4.61 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.98-4.3 2.98-7.34Z"/>
    <path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.43l-3.23-2.5c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.07v2.58A10 10 0 0 0 12 22Z"/>
    <path fill="#FBBC05" d="M6.4 13.91a6 6 0 0 1 0-3.82V7.51H3.07a10 10 0 0 0 0 8.98l3.33-2.58Z"/>
    <path fill="#EA4335" d="M12 5.97c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.51l3.33 2.58C7.19 7.73 9.4 5.97 12 5.97Z"/>
  </svg>;
}

/** A hand-drawn-in-code, fictionalized campus vignette; not an actual route map. */
function CampusPostcardArt() {
  return <svg className="cc-welcome__illustration" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 660" role="presentation" focusable="false">
    <defs>
      <pattern id="cc-grain" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="2" cy="5" r="1.1" fill="#779b77" opacity=".18"/><circle cx="24" cy="24" r="1" fill="#bd9974" opacity=".14"/></pattern>
      <linearGradient id="cc-pond" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#bfe2dd"/><stop offset="1" stopColor="#97c8d3"/></linearGradient>
      <g id="cc-leaf"><path d="M-5 6Q-17-14-2-21Q8-16 5-3Q20-21 25-9Q28 4 9 9Q18 18 7 23Q-5 24-7 11Q-18 25-23 14Q-23 2-5 6Z" fill="#91af7a"/><circle r="3.2" fill="#719361"/></g>
      <g id="cc-flower"><circle cx="0" cy="-5" r="4" fill="#fff9e8"/><circle cx="5" cy="0" r="4" fill="#fff9e8"/><circle cx="0" cy="5" r="4" fill="#fff9e8"/><circle cx="-5" cy="0" r="4" fill="#fff9e8"/><circle r="2.6" fill="#eab863"/></g>
      <g id="cc-tree"><path d="M0 0V22" stroke="#916b50" strokeWidth="6" strokeLinecap="round"/><circle cx="0" cy="-17" r="25" fill="#a7bd7e"/><circle cx="-15" cy="-10" r="17" fill="#90ac75"/><circle cx="15" cy="-8" r="19" fill="#c4d09d"/><circle cx="-3" cy="-28" r="19" fill="#b3c78d"/></g>
      <g id="cc-pin"><path d="M0-24C13-24 21-16 21-5C21 11 0 28 0 28S-21 11-21-5C-21-16-13-24 0-24Z" fill="#db826f" stroke="#fff7e9" strokeWidth="5"/><circle cx="0" cy="-5" r="7" fill="#fff7e9"/></g>
    </defs>
    <rect width="840" height="660" fill="#e5efdb"/>
    <path d="M0 0H840V110Q691 105 614 45Q461-26 335 54Q177 135 0 91Z" fill="#f0edd6"/>
    <path d="M-50 200C132 119 212 180 273 268S431 434 555 380 744 253 894 363" fill="none" stroke="#f5ebcd" strokeWidth="90" strokeLinecap="round"/>
    <path d="M-50 200C132 119 212 180 273 268S431 434 555 380 744 253 894 363" fill="none" stroke="#d6d7b6" strokeWidth="3" strokeDasharray="7 13"/>
    <path d="M-14 570C121 535 186 426 322 438S509 563 681 526 783 467 875 498" fill="none" stroke="#fcf8e9" strokeWidth="57" strokeLinecap="round"/>
    <path d="M-14 570C121 535 186 426 322 438S509 563 681 526 783 467 875 498" fill="none" stroke="#d7d5c0" strokeWidth="3" strokeDasharray="7 15"/>
    <path d="M639-40Q561 72 646 177T703 365Q709 448 773 513T871 702" fill="none" stroke="#aed5d3" strokeWidth="95" strokeLinecap="round"/>
    <path d="M639-40Q561 72 646 177T703 365Q709 448 773 513T871 702" fill="none" stroke="url(#cc-pond)" strokeWidth="77" strokeLinecap="round"/>
    <path d="M622 55q18-12 32 1m-20 18q25-10 40 1m-24 115q18-13 32-2m-13 21q21-10 35 1m-27 220q20-12 35-2m-17 22q24-10 39 0" stroke="#ebf8eb" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".86"/>
    <path d="M250 250L590 200M318 445l84-145m-105-94 69-80" stroke="#fdf9ec" strokeWidth="23" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M250 250L590 200M318 445l84-145m-105-94 69-80" stroke="#d7d5c0" strokeWidth="2.5" strokeDasharray="3 13" fill="none" strokeLinecap="round"/>
    {/* Western's iconic tower: deliberately illustrative, not a geographic claim. */}
    <g transform="translate(365 186)">
      <ellipse cx="22" cy="130" rx="116" ry="14" fill="#789b80" opacity=".14"/>
      <path d="M-80 26h206v103h-206Z" fill="#f0d6b5" stroke="#af987d" strokeWidth="4"/>
      <path d="M-91 26-71 7h194l14 19Z" fill="#bd8f7a"/>
      <path d="M-17-55h79V128h-79Z" fill="#e5bd9f" stroke="#aa8976" strokeWidth="4"/>
      <path d="M-25-55h95L58-81h-72Z" fill="#b7837b"/>
      <path d="M-9-81h61l-29-33Z" fill="#bf8c81"/>
      <path d="M5-98v-22m30 22v-22" stroke="#ab827a" strokeWidth="5"/>
      <rect x="6" y="-36" width="31" height="39" rx="12" fill="#7f9daa" stroke="#f6e8d3" strokeWidth="5"/>
      <rect x="6" y="20" width="31" height="30" rx="11" fill="#7f9daa" stroke="#f6e8d3" strokeWidth="5"/>
      <path d="M8 127V83Q23 64 38 83v44" fill="#6d888b" stroke="#fff2db" strokeWidth="5"/>
      {[-64,-40,80,104].map((x,i)=><rect key={i} x={x} y="53" width="13" height="28" rx="5" fill="#7f9daa" stroke="#fff0d8" strokeWidth="3"/>)}
    </g>
    <g transform="translate(90 355)"><rect x="0" y="0" width="150" height="89" rx="8" fill="#e9c8b8" stroke="#ad9789" strokeWidth="3"/><path d="M-10 0 75-43 160 0Z" fill="#b58880"/><rect x="64" y="38" width="32" height="51" rx="16" fill="#d0a486"/><rect x="18" y="22" width="26" height="30" rx="8" fill="#9db9b3"/><rect x="106" y="22" width="26" height="30" rx="8" fill="#9db9b3"/></g>
    <g transform="translate(487 475)"><rect width="132" height="87" rx="7" fill="#f6ddad" stroke="#bcab86" strokeWidth="3"/><path d="M-10 0 62-50 145 0Z" fill="#e3a16c"/><rect x="22" y="28" width="30" height="29" rx="7" fill="#91bfbd"/><path d="M74 87V41a19 19 0 0 1 38 0v46" fill="#bb8c72"/><path d="M-4 9h140" stroke="#f3edce" strokeWidth="8"/></g>
    <g transform="translate(98 90)"><rect width="133" height="76" rx="7" fill="#f6dcb6" stroke="#bca688" strokeWidth="3"/><path d="M-7 0 65-40 140 0Z" fill="#b88778"/>{[18,52,86].map(x=><rect key={x} x={x} y="25" width="25" height="31" rx="7" fill="#91b7b8"/>)}</g>
    <g transform="translate(596 95)"><rect width="55" height="64" rx="7" fill="#d5dcb7"/><path d="M-8 0 27-33 65 0Z" fill="#dc9b77"/><rect x="19" y="25" width="18" height="39" rx="9" fill="#9ba8a1"/></g>
    <g transform="translate(102 593)"><rect x="-18" y="-12" width="145" height="9" rx="5" fill="#cc9b72"/><path d="M0-3v28m111-28v28" stroke="#ab866f" strokeWidth="6"/><path d="M-5-30h120v14H-5Z" rx="8" fill="#e8b789"/></g>
    <use href="#cc-tree" x="54" y="254" transform="rotate(-8 54 254)"/><use href="#cc-tree" x="740" y="137"/><use href="#cc-tree" x="545" y="89"/><use href="#cc-tree" x="238" y="573"/><use href="#cc-tree" x="709" y="590"/><use href="#cc-tree" x="59" y="492"/><use href="#cc-tree" x="285" y="66"/><use href="#cc-tree" x="575" y="338"/>
    <use href="#cc-leaf" x="277" y="355"/><use href="#cc-leaf" x="559" y="596"/><use href="#cc-leaf" x="59" y="29"/><use href="#cc-leaf" x="804" y="259"/>
    {[ [46,342],[201,289],[315,603],[445,580],[773,342],[523,259],[153,208],[810,605] ].map(([x,y],i)=><use key={i} href="#cc-flower" x={x} y={y}/>)}
    <use href="#cc-pin" x="380" y="72"/><use href="#cc-pin" x="176" y="325"/><use href="#cc-pin" x="532" y="444"/>
    <path d="M386 103Q423 95 441 123M204 316Q254 279 307 322" stroke="#f3aa78" strokeDasharray="6 9" strokeWidth="4" fill="none" strokeLinecap="round"/>
    <g fontFamily="'DM Sans',sans-serif" fontWeight="800" letterSpacing="2" fill="#556a53">
      <rect x="389" y="76" width="115" height="37" rx="17" fill="#fffcf0" stroke="#e9dac0" strokeWidth="2"/><text x="407" y="100" fontSize="14">UC HILL</text>
      <rect x="116" y="267" width="156" height="37" rx="17" fill="#fffcf0" stroke="#e9dac0" strokeWidth="2"/><text x="136" y="291" fontSize="13">THE SPOKE</text>
      <rect x="481" y="395" width="159" height="37" rx="17" fill="#fffcf0" stroke="#e9dac0" strokeWidth="2"/><text x="501" y="419" fontSize="13">CRONYN</text>
    </g>
    <rect width="840" height="660" fill="url(#cc-grain)"/>
  </svg>;
}
