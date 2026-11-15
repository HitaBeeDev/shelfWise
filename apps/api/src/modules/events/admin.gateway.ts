import { Logger } from "@nestjs/common";
import { type OnGatewayInit, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import type { AdminServerToClientEvents, AdminSocketEvent } from "@shelfwise/shared";
import type { Namespace } from "socket.io";

import { AdminSocketAuth, type AdminSocketUser } from "./admin-socket-auth.js";

export const ADMIN_NAMESPACE = "/admin";
/** What a refused client sees in `connect_error` (the web hook refreshes its token once). */
export const ADMIN_ONLY = "Admins only";

type AdminNamespace = Namespace<Record<string, never>, AdminServerToClientEvents>;

/**
 * ★ The admin live feed (CHECKLIST 17): Socket.IO namespace `/admin` on the API's HTTP
 * server, default path `/socket.io`. Server → client only; the event name is the Socket.IO
 * event and the payload is the shared schema's (`apps/web/src/lib/use-order-feed.ts`
 * listens for exactly these).
 *
 * - Handshake: `auth.token` is checked on every (re)connect by AdminSocketAuth (valid
 *   access token + ADMIN in the database); refused → `connect_error` "Admins only", and
 *   the socket never joins. Disconnected when its token expires.
 * - CORS: only WEB_ORIGIN, with credentials (SocketIoAdapter in app.setup.ts).
 * - Only in the HTTP app: the worker builds the same providers without a server, so
 *   `emit` does nothing there (the Redis emitter, a later CHECKLIST 17 item, covers it).
 */
@WebSocketGateway({ namespace: ADMIN_NAMESPACE })
export class AdminGateway implements OnGatewayInit {
  private readonly log = new Logger("AdminGateway");

  @WebSocketServer()
  private readonly namespace: AdminNamespace | undefined;

  constructor(private readonly auth: AdminSocketAuth) {}

  afterInit(namespace: AdminNamespace): void {
    namespace.use((socket, next) => {
      const token = (socket.handshake.auth as { token?: unknown } | undefined)?.token;
      this.auth
        .authenticate(token)
        .then((user) => {
          if (!user) return next(new Error(ADMIN_ONLY));
          Object.assign(socket.data as object, user);
          next();
        })
        .catch((error: unknown) => {
          this.log.warn(`Handshake check failed: ${String(error)}`);
          next(new Error(ADMIN_ONLY));
        });
    });

    // A socket lives no longer than the token it was opened with: at expiry the server
    // disconnects it, and the client reconnects with a fresh token, which is checked again
    // (a demoted admin's open tab loses the feed within 15 minutes).
    namespace.on("connection", (socket) => {
      const { expiresAt } = socket.data as AdminSocketUser;
      const timer = setTimeout(() => socket.disconnect(true), Math.max(0, expiresAt - Date.now()));
      timer.unref();
      socket.once("disconnect", () => clearTimeout(timer));
    });
  }

  /** Whether this process serves sockets (false in the worker). */
  get serving(): boolean {
    return this.namespace !== undefined;
  }

  /** Sends a validated event to every connected admin. */
  emit(event: AdminSocketEvent): void {
    // The union of names loses the name ↔ payload pairing in the types, so this emits
    // through the untyped namespace; AdminEvents has validated the pair.
    (this.namespace as Namespace | undefined)?.emit(event.name, event.payload);
  }
}
