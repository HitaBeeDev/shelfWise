export interface ViewHistory {
  remembering: boolean;
  /** Empty when signed in: the API reads the account's own list. */
  browserViewed: string[];
  setRemembering: (on: boolean) => void;
  /** Rejects when the API refuses, for a switch that rolls back. */
  setRememberingAsync: (on: boolean) => Promise<unknown>;
  record: (productId: string) => void;
  clear: () => void;
  pending: boolean;
}

export interface HistoryUpdate {
  remembering?: boolean;
  add?: string[];
}
