import { Module } from "@nestjs/common";

/**
 * The live order feed: a Socket.IO gateway on /admin that pushes order and stock events to signed-in admins. No REST routes.
 *
 * Contract routes: WebSocket /admin (no REST routes).
 */
@Module({})
export class EventsModule {}
