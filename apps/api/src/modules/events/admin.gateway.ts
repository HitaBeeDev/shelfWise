import { Logger } from "@nestjs/common";
import { type OnGatewayInit, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import type { AdminServerToClientEvents, AdminSocketEvent } from "@shelfwise/shared";
import type { Namespace } from "socket.io";

import { AdminSocketAuth, type AdminSocketUser } from "./admin-socket-auth.js";

export const ADMIN_NAMESPACE = "/admin";
/** The web hook refreshes its token once on this. */
export const ADMIN_ONLY = "Admins only";

type AdminNamespace = Namespace<Record<string, never>, AdminServerToClientEvents>;

/**
 * Server to client only. The worker builds the same providers without a server, so `emit`
 * does nothing there; the Redis emitter covers it.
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

    // A socket lives no longer than its token, so a demoted admin's open tab loses the
    // feed within 15 minutes.
    namespace.on("connection", (socket) => {
      const { expiresAt } = socket.data as AdminSocketUser;
      const timer = setTimeout(() => socket.disconnect(true), Math.max(0, expiresAt - Date.now()));
      timer.unref();
      socket.once("disconnect", () => clearTimeout(timer));
    });
  }

  get serving(): boolean {
    return this.namespace !== undefined;
  }

  emit(event: AdminSocketEvent): void {
    // The union loses the name ↔ payload pairing in the types; AdminEvents validated it.
    (this.namespace as Namespace | undefined)?.emit(event.name, event.payload);
  }
}
