import { useState, useSyncExternalStore } from 'react';
import { Archive, ArrowRight, Cloud, CloudOff, Download, RefreshCw, X } from 'lucide-react';
import { accountsConfigured, returnToGuest } from '../lib/auth';
import type { CloudSync } from '../lib/cloudSync';

const GUEST_STATUS = { phase: 'offline' as const, message: 'Guest memories are stored only in this browser.' };
const subscribeGuest = () => () => {};
const guestSnapshot = () => GUEST_STATUS;

export default function AccountDialog({ cloud, email, onClose, onSignIn }: {
  cloud: CloudSync | null;
  email: string | null;
  onClose: () => void;
  onSignIn: () => void;
}) {
  const status = useSyncExternalStore(cloud?.subscribe ?? subscribeGuest, cloud ? () => cloud.snapshot : guestSnapshot);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const run = async (action: () => Promise<unknown>, success?: string) => {
    setBusy(true); setMessage('');
    try { await action(); if (success) setMessage(success); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  };
  const replaceLocal = async () => {
    if (!cloud) return;
    await cloud.downloadLocalBackup();
    if (!window.confirm('A backup of the current account data has been downloaded. Replace this device’s account copy with the current cloud archive?')) return;
    await cloud.useCloud();
  };
  const replaceCloud = async () => {
    if (!cloud) return;
    if (!window.confirm('Replace the cloud archive with this device’s memories? The other version will stop being the current cloud copy. Download a backup of it first.')) return;
    await cloud.downloadCloudBackup();
    if (!window.confirm('Cloud backup downloaded. Continue with replacing the current cloud copy?')) return;
    await cloud.useLocal();
  };
  const signOutSafely = async () => {
    if (cloud) {
      // Flush even when the debounce timer has not yet fired. A visible
      // 'synced' badge from 1 second ago isn't proof the newest edit uploaded.
      await cloud.syncNow();
      if (cloud.snapshot.phase !== 'synced') {
        if (!window.confirm('Cloud sync is not complete. Download a local backup of this account before signing out?')) return;
        await cloud.downloadLocalBackup();
      }
    }
    await returnToGuest();
  };
  const bringGuest = async () => {
    if (!cloud) return;
    if (!window.confirm('Copy this browser’s guest memories into your account? Existing account memories will be kept. Guest data will remain in this browser.')) return;
    const result = await cloud.importGuest();
    setMessage(`Imported ${result.memoriesAdded} memories and ${result.photosAdded} photos. They will sync automatically.`);
  };
  return <div className="cc-modal-layer" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="cc-about-modal cc-account-modal" role="dialog" aria-modal="true" aria-label="Account and cloud sync">
      <button className="cc-dialog-x" aria-label="Close account settings" onClick={onClose}><X size={20}/></button>
      {email ? <Cloud size={29} color="var(--cc-coral-action)"/> : <CloudOff size={29} color="var(--cc-coral-action)"/>}
      <h2>My archive</h2>
      <p>{email ? `Signed in as ${email}` : 'Continuing as guest'}</p>
      <p className="cc-account-status" role="status" data-phase={status.phase}>{status.message}</p>
      {email && cloud ? <>
        <button className="cc-about-action" disabled={busy || status.phase === 'syncing'} onClick={() => void run(() => cloud.syncNow())}><RefreshCw size={17}/> Sync now</button>
        <button className="cc-about-action" disabled={busy} onClick={() => void run(() => cloud.downloadLocalBackup(), 'Backup downloaded.')}><Download size={17}/> Download a backup</button>
        {status.phase === 'conflict' && <div className="cc-account-conflict">
          <strong>Two versions need your decision</strong>
          <p>Neither copy will be overwritten automatically. Export a backup before choosing.</p>
          <button className="cc-about-action" disabled={busy} onClick={() => void run(() => cloud.downloadCloudBackup(), 'Cloud backup downloaded.')}><Download size={17}/> Download cloud copy first</button>
          <button className="cc-about-action" disabled={busy} onClick={() => void run(replaceLocal)}><Archive size={17}/> Keep cloud version on this device</button>
          <button className="cc-about-action" disabled={busy} onClick={() => void run(replaceCloud)}><Cloud size={17}/> Save this device's version to cloud</button>
        </div>}
        <button className="cc-about-action" disabled={busy || status.phase === 'conflict'} onClick={() => void run(bringGuest)}><Archive size={17}/> Import this browser's guest memories</button>
        <button className="cc-about-action" disabled={busy} onClick={() => void run(signOutSafely)}><ArrowRight size={17}/> Sign out & use guest mode</button>
      </> : <>
        <p className="cc-account-note">Guest memories aren't synced between devices and can be lost if browser data is cleared. Use Time Capsule → Backup & restore to save a copy.</p>
        <button className="cc-about-action" onClick={onSignIn}><ArrowRight size={17}/> {accountsConfigured ? 'Sign in to sync memories' : 'About sign-in'}</button>
      </>}
      {message && <p className="cc-account-feedback" role="status">{message}</p>}
    </section>
  </div>;
}
