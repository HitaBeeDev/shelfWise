"use client";

import { useRef, useState } from "react";

/** Leaving the field and closing both save; the saved copy stops the second from sending again. */
export function useNoteDraft(initial: string, onSave: (note: string) => void) {
  const [note, setNote] = useState(initial);
  const saved = useRef(initial);
  const save = () => {
    if (note.trim() === saved.current.trim()) return;
    saved.current = note;
    onSave(note);
  };
  return { note, setNote, save };
}
