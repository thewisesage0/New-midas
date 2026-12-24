import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const CHANGED = "yakira:questions-changed";
export const questionsChanged = () => window.dispatchEvent(new Event(CHANGED));

/** Unanswered reader questions, for the author's alerts. Rechecks every minute and when the tab returns. */
export function useOpenQuestions(enabled: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) { setCount(0); return; }
    let alive = true;
    const check = async () => {
      const { count: open, error } = await (supabase as any).from("reader_questions")
        .select("id", { count: "exact", head: true }).eq("status", "open");
      if (alive && !error) setCount(open ?? 0);
    };
    void check();
    const timer = window.setInterval(check, 60000);
    window.addEventListener("focus", check);
    window.addEventListener(CHANGED, check);
    return () => { alive = false; window.clearInterval(timer); window.removeEventListener("focus", check); window.removeEventListener(CHANGED, check); };
  }, [enabled]);
  return count;
}
