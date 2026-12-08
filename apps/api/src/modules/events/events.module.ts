import { Global, Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { AdminGateway } from "./admin.gateway.js";
import { AdminEvents } from "./admin-events.js";
import { AdminFeedEmitter } from "./admin-feed-emitter.js";
import { AdminSocketAuth } from "./admin-socket-auth.js";
import { OrderTransactions } from "./order-transactions.js";

@Global()
@Module({
  imports: [AuthModule],
  providers: [AdminEvents, AdminFeedEmitter, AdminGateway, AdminSocketAuth, OrderTransactions],
  exports: [AdminEvents, OrderTransactions],
})
export class EventsModule {}
