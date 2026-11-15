import { Global, Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { AdminGateway } from "./admin.gateway.js";
import { AdminEvents } from "./admin-events.js";
import { AdminFeedEmitter } from "./admin-feed-emitter.js";
import { AdminSocketAuth } from "./admin-socket-auth.js";
import { OrderTransactions } from "./order-transactions.js";

/**
 * The live order feed: a Socket.IO gateway on /admin that pushes order and stock events to signed-in admins. No REST routes.
 *
 * Contract routes: WebSocket /admin (no REST routes). Global: any after-commit step can
 * publish through AdminEvents, and every status-changing transaction runs through
 * OrderTransactions (which publishes `order.status_changed` after the commit).
 */
@Global()
@Module({
  imports: [AuthModule],
  providers: [AdminEvents, AdminFeedEmitter, AdminGateway, AdminSocketAuth, OrderTransactions],
  exports: [AdminEvents, OrderTransactions],
})
export class EventsModule {}
