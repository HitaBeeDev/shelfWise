"use client";

import type { AuthResponse } from "@shelfwise/shared";
import { createContext } from "react";

import type { Session } from "@/lib/auth/session-store";

export interface AuthContextValue {
  session: Session;
  signIn: (result: AuthResponse) => void;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
