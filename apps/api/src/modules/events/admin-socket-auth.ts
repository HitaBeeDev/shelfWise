import { Injectable } from "@nestjs/common";

export interface AdminSocketUser {
  userId: string;
}

/**
 * Who may join the `/admin` live feed: called on every (re)connect with the handshake's
 * `auth.token` (the client sends its current access token each time).
 *
 * Denies everyone until Phase 10 issues access tokens, exactly like AdminGuard does for
 * the admin REST routes; the next CHECKLIST 17 item replaces this with JWT verification
 * plus the ADMIN role check. The gateway doesn't change when it does.
 */
@Injectable()
export class AdminSocketAuth {
  authenticate(_token: unknown): Promise<AdminSocketUser | null> {
    return Promise.resolve(null);
  }
}
