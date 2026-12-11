import { type AuthResponse } from "@shelfwise/shared";

export type AuthMessage = { type: "refreshed"; session: AuthResponse } | { type: "signed-out" };
