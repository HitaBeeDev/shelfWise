import { STORAGE_KEYS } from "@/lib/storage-keys";

export function readSound(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.adminFeedSound) === "on";
  } catch {
    return false;
  }
}
