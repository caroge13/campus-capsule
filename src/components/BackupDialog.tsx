import { useEffect, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Archive, Check, Download, HardDrive, Upload, X } from 'lucide-react';
import { downloadBackup, exportBackup, inspectBackup, restoreBackup, type ImportMode, type ImportResult, type PreparedBackup } from '../lib/backup';

type Props = { onClose: () => void; onRestored: (result: ImportResult) => void };
const readableSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function BackupDialog({ onClose, onRestored }: Props) {
  const [exporting, setExporting] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [prepared, setPrepared] = useState<PreparedBackup | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [persistent, setPersistent] = useState<'unknown' | 'granted' | 'denied' | 'unsupported'>('unknown');
  const busy = exporting || inspecting || importing;

  useEffect(() => {
    void navigator.storage?.persisted?.().then(value => { if (value) setPersistent('granted'); }).catch(() => undefined);
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose, busy]);

  async function exportNow() {
    setExporting(true); setError(''); setMessage('');
    try {
      const { blob, filename, counts } = await exportBackup();
      downloadBackup(blob, filename);
      setMessage(`Backup prepared: ${counts.memoryCount} memories, ${counts.photoCount} photos (${readableSize(blob.size)}). Save the ZIP somewhere safe.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not create a backup.');
    } finally { setExporting(false); }
  }

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    setPrepared(null); setMode('merge'); setConfirmation(''); setError(''); setMessage('');
    if (!file) return;
    setInspecting(true);
    try { setPrepared(await inspectBackup(file)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'That backup could not be opened.'); }
    finally { setInspecting(false); }
  }

  async function importNow() {
    if (!prepared || busy || (mode === 'replace' && confirmation !== 'REPLACE')) return;
    setImporting(true); setError('');
    try {
      const result = await restoreBackup(prepared, mode);
      onRestored(result);
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : 'Unknown error';
      setError(`Restore didn't complete. Your existing diary should be unchanged. ${detail}`);
    } finally { setImporting(false); }
  }

  async function askForPersistence() {
    if (!navigator.storage?.persist) { setPersistent('unsupported'); return; }
    try {
      const granted = await navigator.storage.persist();
      setPersistent(granted ? 'granted' : 'denied');
    } catch { setPersistent('denied'); }
  }

  return (
    <div className="backup-layer" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <section className="backup-dialog" role="dialog" aria-modal="true" aria-labelledby="backup-title">
        <header className="backup-dialog__heading">
          <div><span className="backup-kicker"><Archive size={15} /> Your memories, your keeping</span><h2 id="backup-title">Back up your capsule</h2></div>
          <button type="button" className="backup-close" onClick={onClose} disabled={busy} aria-label="Close backup and restore"><X size={19} /></button>
        </header>
        <p className="backup-intro">Your diary lives in this browser. Keep a separate copy so photos and stories survive a cleared browser, a new laptop, or an accidental goodbye.</p>

        <section className="backup-section">
          <div className="backup-section__title"><h3>Make a backup</h3><span>1 ZIP, including photos</span></div>
          <p>Download a portable file containing memories, custom places, visit dates, and stored photos. Large archives are processed in chunks; the current safety limit is 2 GB, subject to your device and browser.</p>
          <button className="backup-main-button" onClick={() => void exportNow()} disabled={busy}><Download size={17} /> {exporting ? 'Preparing backup…' : 'Download backup ZIP'}</button>
        </section>

        <section className="backup-section">
          <div className="backup-section__title"><h3>Restore a backup</h3><span>Preview before importing</span></div>
          <label className={`backup-file-picker${busy ? ' backup-file-picker--disabled' : ''}`}>
            <Upload size={17} /> {inspecting ? 'Checking backup…' : prepared ? 'Choose a different ZIP' : 'Choose backup ZIP'}
            <input type="file" accept=".zip,application/zip,application/x-zip-compressed" onChange={event => void selectFile(event)} disabled={busy} />
          </label>
          {prepared && <div className="backup-preview">
            <strong>{prepared.preview.fileName}</strong>
            <span>Created {new Date(prepared.preview.exportedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })} · {readableSize(prepared.preview.bytes)}</span>
            <div className="backup-preview__counts"><span>{prepared.preview.memoryCount} memories</span><span>{prepared.preview.photoCount} photos</span><span>{prepared.preview.placeCount} saved places</span><span>{prepared.preview.visitCount} visit records</span></div>
            <fieldset className="backup-import-mode">
              <legend>How should we restore it?</legend>
              <label><input type="radio" name="restore-mode" checked={mode === 'merge'} onChange={() => { setMode('merge'); setConfirmation(''); }} /> <span><strong>Add what's missing</strong><small>Recommended. Keeps current memories and adds missing entries with their photos. Matching memories and their existing photos stay untouched.</small></span></label>
              <label><input type="radio" name="restore-mode" checked={mode === 'replace'} onChange={() => setMode('replace')} /> <span><strong>Replace this diary</strong><small>Deletes all current local memories, photos, places, and visit dates, then restores exactly what's in the ZIP.</small></span></label>
            </fieldset>
            {mode === 'replace' && <div className="backup-replace-warning">
              <p><AlertTriangle size={16} /> This cannot be undone without another backup. Download a fresh backup of your current diary first.</p>
              <label>Type <strong>REPLACE</strong> to confirm <input value={confirmation} onChange={event => setConfirmation(event.target.value)} placeholder="REPLACE" autoComplete="off" /></label>
            </div>}
            <button className={mode === 'replace' ? 'backup-import-button backup-import-button--danger' : 'backup-import-button'} onClick={() => void importNow()} disabled={busy || (mode === 'replace' && confirmation !== 'REPLACE')}><Check size={16} /> {importing ? 'Restoring…' : mode === 'merge' ? 'Add missing entries' : 'Replace and restore diary'}</button>
          </div>}
        </section>

        <div className="backup-storage-note">
          <HardDrive size={17} />
          <div><strong>Local storage isn't a permanent backup.</strong><p>Browser cleanup or switching devices can remove your diary. Keep a ZIP outside this browser. For large diaries, try exporting and restoring a test copy before relying on it; mobile browsers may have tighter limits. Cloud sync is planned for a later release.</p>
            {persistent === 'granted' ? <span className="backup-persistence">✓ Browser storage protection enabled on this device (still not a backup).</span>
              : <button onClick={() => void askForPersistence()}>{persistent === 'denied' ? 'Storage protection unavailable · Try again' : persistent === 'unsupported' ? 'Storage protection is not supported here' : 'Request extra local storage protection'}</button>}
          </div>
        </div>
        {error && <p className="backup-error" role="alert">{error}</p>}
        {message && <p className="backup-success" role="status">{message}</p>}
      </section>
    </div>
  );
}
