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
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId: string) => {
    const [{ data: profileData }, { data: roleData }] = await Promise.all([
      db.from("profiles").select("id,username,display_name,bio,avatar_path").eq("id", userId).maybeSingle(),
      db.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
    ]);
    setProfile(profileData ?? null);
    setRole(roleData?.role === "author" ? "author" : "reader");
  }, []);

  const refreshProfile = useCallback(async () => {
    const current = session?.user;
    if (current) await loadProfile(current.id);
  }, [loadProfile, session?.user]);

  useEffect(() => {
    let alive = true;

    const applySession = async (next: Session | null) => {
      if (!alive) return;
      setSession(next);
      if (next?.user) {
        try {
          await loadProfile(next.user.id);
        } catch {
          if (alive) {
            setProfile(null);
            setRole("reader");
          }
        }
      } else {
        setProfile(null);
        setRole("reader");
      }
      if (alive) setLoading(false);
    };

    void supabase.auth.getSession().then(({ data }) => applySession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      void applySession(next);
    });

    return () => {
      alive = false;
      subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setRole("reader");
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    session, user: session?.user ?? null, profile, role, loading, refreshProfile, signOut,
  }), [session, profile, role, loading, refreshProfile, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
