export type WritableStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function safeStorage(): Storage | undefined {
  try {
    return typeof window === "undefined" ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}
