import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { extractManuscriptText } from "@/lib/ai-book-ingest";

const db = supabase as any;
const MAX_CHARS = 60000;
type Reference = { id: string; file_name: string; unlock_chapter: number | null };

const unlockLabel = (chapter: number | null) =>
  chapter === null ? "Only readers who finished the book" : chapter === 0 ? "All readers" : `Readers at chapter ${chapter} or later`;

/** Notes this one character can check while chatting. */
export function CharacterReferences({ characterId }: { characterId: string }) {
  const [files, setFiles] = useState<Reference[]>([]);
  const [who, setWho] = useState<"finished" | "all" | "chapter">("finished");
  const [chapter, setChapter] = useState("1");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await db.from("ai_character_references").select("id,file_name,unlock_chapter").eq("character_id", characterId).order("created_at");
    if (error) setMessage(error.message);
    else setFiles(data ?? []);
  }, [characterId]);
  useEffect(() => { void load(); }, [load]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const unlock = who === "finished" ? null : who === "all" ? 0 : Number(chapter);
    if (unlock !== null && (!Number.isInteger(unlock) || (who === "chapter" && unlock < 1))) { setMessage("Enter a chapter number of 1 or more."); return; }
    setBusy(true); setMessage("Reading the file…");
    try {
      const content = await extractManuscriptText(file);
      if (content.length > MAX_CHARS) throw new Error("That file is too long for a reference. Keep it under about 10,000 words.");
      const { error } = await db.from("ai_character_references").insert({ character_id: characterId, file_name: file.name, content, unlock_chapter: unlock });
      if (error) throw error;
      setMessage("Added. The character will use it from the next message.");
      await load();
    } catch (e: any) {
      setMessage(e?.message || "The file could not be added.");
    }
    setBusy(false);
  }

  async function remove(file: Reference) {
    if (!window.confirm(`Remove ${file.file_name} from this character?`)) return;
    const { error } = await db.from("ai_character_references").delete().eq("id", file.id);
    if (error) setMessage(error.message);
    else { setMessage("Removed."); await load(); }
  }

  return (
    <div className="rounded-2xl border border-brand/20 bg-card/50 p-5 md:p-7">
      <h3 className="font-display text-2xl text-ink">Reference files</h3>
      <p className="mt-2 text-xs leading-relaxed text-subtle">Character sheets or notes this character can check (PDF, DOCX, ePub, TXT or MD; text only). Choose who may learn what’s in the file before adding it.</p>
      <ul className="mt-4 space-y-2">
        {files.map(file => <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/10 p-3 text-sm text-ink">
          <span>{file.file_name}<span className="block text-[11px] text-subtle">{unlockLabel(file.unlock_chapter)}</span></span>
          <button type="button" onClick={() => void remove(file)} className="text-xs text-red-700 underline">Remove</button>
        </li>)}
      </ul>
      <label className="mt-4 block text-xs text-subtle">Who can it be used for?
        <select value={who} onChange={e => setWho(e.target.value as typeof who)} className="console-input">
          <option value="finished">Only readers who finished the book (safest)</option>
          <option value="chapter">Readers from a chapter onwards</option>
          <option value="all">All readers (no spoilers inside)</option>
        </select>
      </label>
      {who === "chapter" && <label className="mt-3 block text-xs text-subtle">From chapter<input type="number" min={1} value={chapter} onChange={e => setChapter(e.target.value)} className="console-input" /></label>}
      <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand bg-brand px-6 py-3 text-xs font-semibold text-white"><Upload size={14} />{busy ? "Adding…" : "Add file"}
        <input type="file" accept=".pdf,.docx,.epub,.txt,.md" onChange={upload} disabled={busy} className="sr-only" />
      </label>
      {message && <p role="status" className="mt-3 text-xs text-ink">{message}</p>}
    </div>
  );
}
