import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Camera, UserRound, Save, ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { AuthWall } from "@/components/AuthWall";

const db = supabase as any;

function ProfileEditor() {
  const { user, profile, refreshProfile } = useAuth();
  const [username, setUsername] = useState(profile?.username ?? "");
  const [displayName, setDisplayName] = useState(profile?.display_name ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [avatarPath, setAvatarPath] = useState(profile?.avatar_path ?? "");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setUsername(profile?.username ?? "");
    setDisplayName(profile?.display_name ?? "");
    setBio(profile?.bio ?? "");
    setAvatarPath(profile?.avatar_path ?? "");
  }, [profile]);

  const avatarUrl = avatarPath ? db.storage.from("reader-avatars").getPublicUrl(avatarPath).data.publicUrl : "";

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) { setError("Choose an image file."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Avatar must be smaller than 5 MB."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await db.storage.from("reader-avatars").upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;
      setAvatarPath(path);
      setNotice("Photo uploaded. Save your profile to apply it.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not upload image.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    const clean = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
    if (clean.length < 3) { setError("Username must be at least 3 characters."); return; }
    setBusy(true); setError(""); setNotice("");
    const { error: updateError } = await db.from("profiles").update({
      username: clean,
      display_name: displayName.trim() || clean,
      bio: bio.trim() || null,
      avatar_path: avatarPath || null,
    }).eq("id", user.id);
    if (updateError) setError(updateError.message);
    else { await refreshProfile(); setNotice("Your profile has been updated."); }
    setBusy(false);
  }

  return (
    <section className="min-h-[78vh] pt-36 pb-24 px-5">
      <div className="mx-auto max-w-3xl">
        <Link to="/group-chat" className="inline-flex items-center gap-2 font-tech text-[9px] uppercase tracking-widest text-steel hover:text-flame"><ArrowLeft size={13} /> Reader room</Link>
        <div className="glass-dark mt-6 rounded-2xl border border-flame/20 p-7 md:p-10">
          <p className="font-tech text-[9px] uppercase tracking-[0.3em] text-flame">Your reader identity</p>
          <h1 className="mt-3 font-display text-4xl md:text-5xl text-ivory tracking-wider">Edit profile.</h1>
          <div className="mt-8 flex items-center gap-5">
            <div className="h-20 w-20 overflow-hidden rounded-full border border-flame/50 bg-flame/10 grid place-items-center text-flame">
              {avatarUrl ? <img src={avatarUrl} alt="Profile avatar" className="h-full w-full object-cover" /> : <UserRound size={30} />}
            </div>
            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-flame/40 bg-flame/10 px-5 py-3 font-tech text-[9px] uppercase tracking-widest text-ivory hover:bg-flame/20">
                <Camera size={14} /> Change photo
                <input type="file" accept="image/*" onChange={uploadAvatar} className="sr-only" />
              </label>
              <p className="mt-2 text-[11px] text-steel">JPG, PNG or WebP · up to 5 MB</p>
            </div>
          </div>
          <form onSubmit={save} className="mt-8 space-y-5">
            <label className="block"><span className="mb-2 block font-tech text-[9px] uppercase tracking-widest text-steel">Username</span><input required minLength={3} maxLength={32} value={username} onChange={e => setUsername(e.target.value)} className="w-full rounded-xl border border-ivory/10 bg-secondary/70 px-4 py-3.5 text-sm text-ivory outline-none focus:border-flame/50" /></label>
            <label className="block"><span className="mb-2 block font-tech text-[9px] uppercase tracking-widest text-steel">Display name</span><input value={displayName} onChange={e => setDisplayName(e.target.value)} className="w-full rounded-xl border border-ivory/10 bg-secondary/70 px-4 py-3.5 text-sm text-ivory outline-none focus:border-flame/50" /></label>
            <label className="block"><span className="mb-2 block font-tech text-[9px] uppercase tracking-widest text-steel">Bio</span><textarea rows={3} maxLength={180} value={bio} onChange={e => setBio(e.target.value)} placeholder="A little about your reading taste…" className="w-full resize-y rounded-xl border border-ivory/10 bg-secondary/70 px-4 py-3.5 text-sm text-ivory outline-none placeholder:text-steel/60 focus:border-flame/50" /></label>
            <p className="text-xs text-steel">Email: {user?.email}</p>
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            {notice && <p role="status" className="text-sm text-flame">{notice}</p>}
            <button disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-flame bg-flame/15 px-7 py-3.5 font-tech text-[10px] uppercase tracking-widest text-ivory disabled:opacity-50"><Save size={14} /> {busy ? "Saving…" : "Save profile"}</button>
          </form>
        </div>
      </div>
    </section>
  );
}

export function ProfilePage() {
  return <AuthWall><ProfileEditor /></AuthWall>;
}
