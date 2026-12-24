import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export type ReaderProfile = {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_path: string | null;
};

type AccountRole = "reader" | "author";

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: ReaderProfile | null;
  role: AccountRole;
  /** Developers also have the author role. */
  isDeveloper: boolean;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const db = supabase as any;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ReaderProfile | null>(null);
  const [role, setRole] = useState<AccountRole>("reader");
  const [developerId, setDeveloperId] = useState<string | null>(null);
  const [sessionLoading, setLoading] = useState(true);
  const [roleLoadedFor, setRoleLoadedFor] = useState<string | null>(null);
  // Signed-in users count as loading until their role is known, so the author never sees "Author access only".
  const loading = sessionLoading || Boolean(session?.user && roleLoadedFor !== session.user.id);

  const loadProfile = useCallback(async (userId: string) => {
    try {
    const [{ data: profileData }, { data: roleData }, { data: developerData }] = await Promise.all([
      db.from("profiles").select("id,username,display_name,bio,avatar_path").eq("id", userId).maybeSingle(),
      db.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
      db.from("developers").select("user_id").eq("user_id", userId).maybeSingle(),
    ]);
    setDeveloperId(developerData ? userId : null);
    setProfile(profileData ?? null);
    setRole(roleData?.role === "author" ? "author" : "reader");
    } finally { setRoleLoadedFor(userId); }
  }, []);

  const refreshProfile = useCallback(async () => {
    const current = session?.user;
    if (current) await loadProfile(current.id);
  }, [loadProfile, session?.user]);

  useEffect(() => {
    let alive = true;

    // Initial session check happens outside the auth event callback.
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      if (data.session?.user) {
        try { await loadProfile(data.session.user.id); }
        catch { if (alive) { setProfile(null); setRole("reader"); } }
      } else {
        setProfile(null);
        setRole("reader");
      }
      if (alive) setLoading(false);
    });

    // Do not await database requests inside onAuthStateChange: defer profile
    // loading until the Supabase auth callback has returned.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!alive) return;
      setSession(next);
      setLoading(false);
      // If Supabase sends a reset link to another page, still ask for the new password.
      if (_event === "PASSWORD_RECOVERY" && window.location.pathname !== "/reset-password") window.location.replace("/reset-password");
      if (next?.user) {
        window.setTimeout(() => { if (alive) void loadProfile(next.user.id); }, 0);
      } else {
        setProfile(null);
        setRole("reader");
      }
    });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setRoleLoadedFor(null);
    setProfile(null);
    setRole("reader");
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    session, user: session?.user ?? null, profile, role, isDeveloper: Boolean(session?.user && developerId === session.user.id), loading, refreshProfile, signOut,
  }), [session, profile, role, developerId, loading, refreshProfile, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
