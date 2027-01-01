import React from 'react';
import type { User } from '@supabase/supabase-js';
import type { CloudSync } from './lib/cloudSync';
import ReactDOM from 'react-dom/client';
import { restoreIdentity, supabase } from './lib/auth';
import { selectStorageScope } from './lib/storageScope';
import 'maplibre-gl/dist/maplibre-gl.css';
import './styles.css';
import './m5-2.css';
import './m5-3.css';
import './m5-4.css';
import './m5-4-1.css';
import './m5-5.css';
import './m5-6a.css';
import './m5-6a-2.css';
import './m5-6b.css';
import './curated-explore.css';
import './m5-6c1.css';
import './m5-8.css';
import './m5-9.css';
import './m6-0.css';
import './m6-0-3.css';
import './m6-1-5.css';

// The storage scope must be chosen BEFORE loading App/db and their consumers.
// Guest keeps the existing `campus-capsule-v1` IndexedDB unchanged.
async function start() {
  let user: User | null = null;
  try { user = await restoreIdentity(); }
  catch (error) { console.warn('Could not restore account session; opening guest archive.', error); }
  selectStorageScope(user?.id ?? null);
  const [{ default: App }, { returnToGuest }] = await Promise.all([import('./App'), import('./lib/auth')]);
  let cloud: CloudSync | null = null;
  if (user) {
    const { CloudSync } = await import('./lib/cloudSync');
    cloud = new CloudSync(user);
    await cloud.initialize();
  }
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode><App userEmail={user?.email ?? null} userId={user?.id ?? null}
      initialTourSeen={user?.user_metadata?.campus_capsule_walkthrough_v1 === true}
      cloud={cloud} onGuest={returnToGuest}/></React.StrictMode>,
  );
  // Supabase shares the session across tabs. If someone signs in/out in a
  // different tab, remount with the correct IndexedDB account scope.
  const mountedUserId = user?.id ?? null;
  supabase?.auth.onAuthStateChange((event, session) => {
    if ((event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED')
        && (session?.user.id ?? null) !== mountedUserId) {
      window.location.reload();
    }
  });
}
void start().catch(error => {
  const root = document.getElementById('root');
  if (root) {
    const container = document.createElement('div');
    container.style.cssText = 'font:16px/1.6 system-ui;padding:32px;max-width:600px;margin:10vh auto';
    container.textContent = `Campus Capsule couldn't start: ${error instanceof Error ? error.message : String(error)}. Please refresh or check your console.`;
    root.appendChild(container);
  }
});
