import { Global, Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { AdminGateway } from "./admin.gateway.js";
import { AdminEvents } from "./admin-events.js";
import { AdminSocketAuth } from "./admin-socket-auth.js";

/**
 * The live order feed: a Socket.IO gateway on /admin that pushes order and stock events to signed-in admins. No REST routes.
 *
 * Contract routes: WebSocket /admin (no REST routes). Global: any after-commit step can
 * publish through AdminEvents.
 */
@Global()
@Module({
  imports: [AuthModule],
  providers: [AdminEvents, AdminGateway, AdminSocketAuth],
  exports: [AdminEvents],
})
export class EventsModule {}
