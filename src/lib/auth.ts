import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

/** Never put a Supabase service-role/secret key in VITE_* variables. */
export const accountsConfigured = Boolean(url && key);
export const supabase: SupabaseClient | null = accountsConfigured
  ? createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  })
  : null;

/** Returns the locally active signed-in identity; the cloud always enforces RLS. */
export async function restoreIdentity(): Promise<User | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(error.message);
  return data.session?.user ?? null;
}

/** Redirects to Google's hosted sign-in page; Supabase handles the OAuth callback.
 * No Google client secret is ever placed in browser code. */
export async function signInWithGoogle(): Promise<void> {
  if (!supabase) throw new Error('Account sign-in is not configured on this deployment.');
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}${window.location.pathname}` },
  });
  if (error) throw new Error(error.message);
}

export async function returnToGuest(): Promise<void> {
  const entryKey = 'campus-capsule.enter-guest-map-after-signout.v1';
  // Set before signOut: Supabase can trigger the App's auth-state reload itself.
  try { sessionStorage.setItem(entryKey, 'yes'); } catch { /* optional */ }
  if (supabase) {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) {
      try { sessionStorage.removeItem(entryKey); } catch { /* optional */ }
      throw new Error(error.message);
    }
  }
  window.location.reload();
}
