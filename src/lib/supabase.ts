import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const configured = !!(url && anonKey);

/**
 * The session is kept in sessionStorage, so closing the tab signs the person out. The anon key grants
 * nothing by itself: every screen calls a database function that checks the signed-in user's staff role.
 */
export const supabase: SupabaseClient | null = configured
  ? createClient(url!, anonKey!, {
    auth: { storage: window.sessionStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  })
  : null;

export const IMAGE_BUCKET = 'post-images';
