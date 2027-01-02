import type { Entry } from "@/types/Entry";
import { useState, useEffect } from "react";
import { loadJournal, saveJournal } from "@/services/journal";
import type { Profile } from "@/services/auth";
import { samples } from "@/utils/samples";

export function useJournal(user: Profile, warn: (message: string) => void) {
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    loadJournal(user)
      .then((data) => {
        setEntries(data ?? samples);
        if (!data) return saveJournal(user, samples);
      })
      .catch(() => warn("Can't access local storage."));
  }, []);

  async function save(data: Entry[]) {
    try {
      await saveJournal(user, data);
      setEntries(data);
      return true;
    } catch {
      warn("Could not save. Check browser storage or try a smaller file.");
      return false;
    }
  }
  return { entries, save };
}
