import { Global, Module } from "@nestjs/common";

import { AdminEvents } from "./admin-events.js";

/**
 * The live order feed: a Socket.IO gateway on /admin that pushes order and stock events to signed-in admins. No REST routes.
 *
 * Contract routes: WebSocket /admin (no REST routes). Global: any after-commit step can
 * publish through AdminEvents.
 */
@Global()
@Module({ providers: [AdminEvents], exports: [AdminEvents] })
export class EventsModule {}
