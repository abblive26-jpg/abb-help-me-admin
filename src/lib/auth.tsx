import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { api, type StaffRole } from './api';
import { supabase } from './supabase';

/** Signed out after this long without any interaction. */
const IDLE_MS = 30 * 60_000;

interface AuthState {
  loading: boolean;
  session: Session | null;
  role: StaffRole | null;
  isAdmin: boolean;
  signIn(email: string, password: string): Promise<string | null>;
  signOut(): Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);
export const useAuth = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<StaffRole | null>(null);

  const loadRole = useCallback(async (s: Session | null) => {
    if (!s) { setRole(null); return null; }
    try {
      const r = await api.myRole();
      setRole(r);
      return r;
    } catch {
      setRole(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      const r = await loadRole(data.session);
      if (data.session && !r) await supabase!.auth.signOut();
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) setRole(null); });
    return () => data.subscription.unsubscribe();
  }, [loadRole]);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
    setSession(null);
    setRole(null);
  }, []);

  // Idle timeout.
  useEffect(() => {
    if (!session) return;
    let timer = window.setTimeout(signOut, IDLE_MS);
    const reset = () => { window.clearTimeout(timer); timer = window.setTimeout(signOut, IDLE_MS); };
    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => { window.clearTimeout(timer); events.forEach((e) => window.removeEventListener(e, reset)); };
  }, [session, signOut]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return 'The dashboard is not connected to Supabase.';
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data.session) return 'Email or password is not correct.';
    const r = await loadRole(data.session);
    if (!r) {
      await supabase.auth.signOut();
      return 'This account does not have access to the admin console.';
    }
    setSession(data.session);
    return null;
  }, [loadRole]);

  const value = useMemo<AuthState>(() => ({
    loading, session, role, isAdmin: role === 'admin', signIn, signOut,
  }), [loading, session, role, signIn, signOut]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
