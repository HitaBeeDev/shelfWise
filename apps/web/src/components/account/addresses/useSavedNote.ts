import { useEffect, useRef, useState } from "react";

const NOTE_MS = 2000;

export function useSavedNote() {
  const [noteId, setNoteId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    noteId,
    showNote: (id: string) => {
      setNoteId(id);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setNoteId(null), NOTE_MS);
    },
  };
}
