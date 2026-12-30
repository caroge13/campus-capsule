import { liveQuery } from 'dexie';
import type { User } from '@supabase/supabase-js';
import { supabase } from './auth';
import { createCapsuleDatabase, db } from './db';
import { downloadBackup, exportBackup, inspectBackup, restoreBackup } from './backup';

const BUCKET = 'campus-capsule-archives';
type Remote = { revision: number; object_path: string } | null;
export type CloudStatus = {
  phase: 'loading' | 'pending' | 'synced' | 'syncing' | 'offline' | 'conflict';
  message: string;
};

type Listener = () => void;
const readableError = (error: unknown) => error instanceof Error ? error.message : String(error);
const jsonSorted = <T extends { id?: string; placeId?: string }>(items: T[]) =>
  [...items].sort((a,b) => String(a.id ?? a.placeId).localeCompare(String(b.id ?? b.placeId)));

/** Content-only fingerprint: exportedAt and the internal sync metadata are excluded. */
async function fingerprint(): Promise<string> {
  const [places, memories, photos, visits, wishes] = await db.transaction('r',
    db.customPlaces, db.memories, db.photos, db.placeVisits, db.explorePlaces,
    () => Promise.all([
      db.customPlaces.toArray(), db.memories.toArray(), db.photos.toArray(),
      db.placeVisits.toArray(), db.explorePlaces.toArray(),
    ]));
  const content = JSON.stringify([
    jsonSorted(places), jsonSorted(memories),
    jsonSorted(photos.map(({ data, ...photo }) => ({ ...photo, size: data.size, mime: data.type }))),
    jsonSorted(visits), jsonSorted(wishes),
  ]);
  const bytes = new TextEncoder().encode(content);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,'0')).join('');
}

async function hasArchiveData(): Promise<boolean> {
  const counts = await Promise.all([
    db.customPlaces.count(), db.memories.count(), db.photos.count(),
    db.placeVisits.count(), db.explorePlaces.count(),
  ]);
  return counts.some(Boolean);
}

export class CloudSync {
  private status: CloudStatus = { phase: 'loading', message: 'Checking your private archive…' };
  private listeners = new Set<Listener>();
  private busy = false;
  private started = false;
  private timer: number | null = null;
  private subscription: { unsubscribe: () => void } | null = null;

  constructor(private user: User) {}
  get snapshot() { return this.status; }
  subscribe = (listener: Listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  private publish(phase: CloudStatus['phase'], message: string) {
    this.status = { phase, message };
    this.listeners.forEach(listener => listener());
  }
  private schedule() {
    if (!this.started || this.status.phase === 'conflict') return;
    if (this.status.phase === 'synced') this.publish('pending', 'Checking recent changes before saving…');
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { void this.syncNow(); }, 3500);
  }

  private async remote(): Promise<Remote> {
    if (!supabase) throw new Error('Accounts have not been configured.');
    const { data, error } = await supabase.from('capsule_archives')
      .select('revision,object_path').eq('user_id', this.user.id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? { revision: data.revision as number, object_path: data.object_path as string } : null;
  }

  async initialize(): Promise<void> {
    try {
      const remote = await this.remote();
      const meta = await db.syncMetadata.get('archive');
      const sig = await fingerprint();
      const localDirty = meta ? meta.signature !== sig : await hasArchiveData();
      if (remote && (!meta || meta.revision !== remote.revision)) {
        if (localDirty) this.publish('conflict', 'This device and your cloud archive both have changes. Choose which to keep.');
        else await this.download(remote);
      } else if (!remote && meta) {
        this.publish('conflict', 'The cloud archive is missing. Your local copy is safe; choose how to proceed.');
      } else if (remote && localDirty) {
        // A previously synced device may have unsent offline edits after a
        // reload. Do not display 'synced' until they are committed.
        await this.upload(remote.revision);
      } else if (!remote && localDirty) {
        await this.upload(null);
      } else {
        this.publish('synced', remote ? 'All memories saved to your account.' : 'Account ready. Your first memory will sync automatically.');
      }
    } catch (error) {
      if (readableError(error).includes('LOCAL_EDIT_DURING_DOWNLOAD'))
        this.publish('conflict', 'A memory changed while cloud data was loading. Your local data is safe; choose which version to keep.');
      else if (readableError(error).includes('ARCHIVE_CONFLICT'))
        this.publish('conflict', 'Another device changed your cloud archive. Your local memories remain safe; choose which version to keep.');
      else this.publish('offline', `Couldn't reach your cloud archive: ${readableError(error)}. Local changes remain on this device.`);
    } finally {
      this.started = true;
      this.trackChanges();
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('focus', this.handleOnline);
    }
  }
  private handleOnline = () => { if (this.status.phase !== 'conflict') this.schedule(); };
  private trackChanges() {
    this.subscription = liveQuery(() => Promise.all([
      db.customPlaces.toArray(), db.memories.toArray(), db.photos.toArray(),
      db.placeVisits.toArray(), db.explorePlaces.toArray(),
    ])).subscribe({ next: () => this.schedule(), error: error => this.publish('offline', readableError(error)) });
  }

  private async download(remote: NonNullable<Remote>) {
    if (!supabase) throw new Error('Cloud account is not configured.');
    // Editing during a slow cloud download must not silently destroy new local
    // memories. Detect that race BEFORE the replace transaction begins.
    const before = await fingerprint();
    this.publish('syncing', 'Loading your cloud memories…');
    const { data, error } = await supabase.storage.from(BUCKET).download(remote.object_path);
    if (error || !data) throw new Error(error?.message ?? 'Could not download archive.');
    const backup = await inspectBackup(new File([data], 'cloud-archive.zip', { type: 'application/zip' }));
    if ((await fingerprint()) !== before) throw new Error('LOCAL_EDIT_DURING_DOWNLOAD');
    await restoreBackup(backup, 'replace');
    const signature = await fingerprint();
    await db.syncMetadata.put({ key: 'archive', revision: remote.revision, signature });
    this.publish('synced', 'All memories saved to your account.');
  }

  private async upload(expected: number | null) {
    if (!supabase) throw new Error('Accounts have not been configured.');
    this.publish('syncing', 'Saving your memories to your account…');
    const sig = await fingerprint();
    const { blob } = await exportBackup();
    if (blob.size > 50 * 1024 * 1024) throw new Error('Cloud archive exceeds 50 MB. Export a local backup and reduce photo usage.');
    const path = `${this.user.id}/${crypto.randomUUID()}.zip`;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, blob, {
      contentType: 'application/zip', upsert: false,
    });
    if (uploadError) throw new Error(uploadError.message);
    const { data: revision, error: commitError } = await supabase.rpc('commit_capsule_archive', {
      expected_revision: expected, next_object_path: path,
    });
    if (commitError || typeof revision !== 'number') {
      // Failed commits leave no changed cloud pointer. Remove the orphan upload.
      void supabase.storage.from(BUCKET).remove([path]);
      throw new Error(commitError?.message ?? 'Cloud archive commit failed.');
    }
    await db.syncMetadata.put({ key: 'archive', revision, signature: sig });
    this.publish('synced', 'All memories saved to your account.');
    // Changes made during upload are still local: schedule another pass.
    if (await fingerprint() !== sig) this.schedule();
  }

  async syncNow(): Promise<void> {
    if (!this.started || this.busy || this.status.phase === 'conflict') return;
    this.busy = true;
    try {
      const remote = await this.remote();
      const meta = await db.syncMetadata.get('archive');
      const sig = await fingerprint();
      const localDirty = meta ? meta.signature !== sig : await hasArchiveData();
      if (!remote && !meta && !localDirty) {
        this.publish('synced', 'Account ready. Your first memory will sync automatically.');
      } else if (remote && (!meta || meta.revision !== remote.revision)) {
        if (localDirty) this.publish('conflict', 'Another device has updated your archive. Your local changes have not been overwritten.');
        else await this.download(remote);
      } else if (!remote && meta) {
        this.publish('conflict', 'The cloud archive is missing. Your local data is still here.');
      } else if (localDirty) {
        await this.upload(remote?.revision ?? null);
      } else {
        this.publish('synced', 'All memories saved to your account.');
      }
    } catch (error) {
      const msg = readableError(error);
      if (msg.includes('ARCHIVE_CONFLICT')) this.publish('conflict', 'Another device updated this archive. Choose which version to keep.');
      else if (msg.includes('LOCAL_EDIT_DURING_DOWNLOAD')) this.publish('conflict', 'A memory changed during download. Nothing was replaced; choose which copy to keep.');
      else this.publish('offline', `Cloud sync paused: ${msg}. Your local data remains safe.`);
    } finally { this.busy = false; }
  }

  /** Use cloud, after explicit local backup and user confirmation in the UI. */
  async useCloud(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const remote = await this.remote();
      if (!remote) throw new Error('No cloud archive exists.');
      await this.download(remote);
    } catch (error) {
      if (readableError(error).includes('LOCAL_EDIT_DURING_DOWNLOAD'))
        this.publish('conflict', 'Your archive changed during download. Please back up and try again.');
      else this.publish('offline', `Cloud download failed: ${readableError(error)}`);
      throw error;
    } finally { this.busy = false; }
  }

  /** Explicitly overwrite cloud when resolving a conflict; never automatic. */
  async useLocal(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const remote = await this.remote();
      await this.upload(remote?.revision ?? null);
    } catch (error) {
      this.publish('conflict', `Could not replace cloud archive: ${readableError(error)}`);
      throw error;
    } finally { this.busy = false; }
  }

  async importGuest(): Promise<{ memoriesAdded: number; photosAdded: number }> {
    if (this.busy || this.status.phase === 'conflict') throw new Error('Finish the current sync or resolve its conflict before importing.');
    this.busy = true;
    const guestDb = createCapsuleDatabase('campus-capsule-v1');
    try {
      const { blob } = await exportBackup(guestDb);
      const prepared = await inspectBackup(new File([blob], 'guest-memories.zip', { type: 'application/zip' }));
      const result = await restoreBackup(prepared, 'merge');
      this.schedule();
      return { memoriesAdded: result.memoriesAdded, photosAdded: result.photosAdded };
    } finally { guestDb.close(); this.busy = false; }
  }

  async downloadLocalBackup() {
    const backup = await exportBackup();
    downloadBackup(backup.blob, backup.filename);
  }

  /** Save the cloud copy before explicitly overwriting it with local edits. */
  async downloadCloudBackup() {
    if (!supabase) throw new Error('Cloud account is not configured.');
    const current = await this.remote();
    if (!current) throw new Error('No cloud archive exists to back up.');
    const { data, error } = await supabase.storage.from(BUCKET).download(current.object_path);
    if (error || !data) throw new Error(error?.message ?? 'Cloud backup download failed.');
    // Validate ZIP structure before offering it as a backup.
    await inspectBackup(new File([data], 'cloud-copy.zip', { type: 'application/zip' }));
    downloadBackup(data, `campus-capsule-cloud-revision-${current.revision}.zip`);
  }

  dispose() {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.subscription?.unsubscribe();
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('focus', this.handleOnline);
    this.listeners.clear();
  }
}
