import { Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { ZodSerializerInterceptor } from "nestjs-zod";

import { CacheModule } from "./cache/cache.module.js";
import { AllExceptionsFilter } from "./common/exception.filter.js";
import { LoggingModule } from "./common/logging.js";
import { ValidationPipe } from "./common/validation.js";
import { ConfigModule } from "./config/config.module.js";
import { EmbeddingsModule } from "./embeddings/embeddings.module.js";
import { HealthModule } from "./health/health.module.js";
import { MailModule } from "./mail/mail.module.js";
import { AdminModule } from "./modules/admin/admin.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { AuthorsModule } from "./modules/authors/authors.module.js";
import { CartModule } from "./modules/cart/cart.module.js";
import { EventsModule } from "./modules/events/events.module.js";
import { GenresModule } from "./modules/genres/genres.module.js";
import { InventoryModule } from "./modules/inventory/inventory.module.js";
import { OrdersModule } from "./modules/orders/orders.module.js";
import { PaymentsModule } from "./modules/payments/payments.module.js";
import { ProductsModule } from "./modules/products/products.module.js";
import { ReviewsModule } from "./modules/reviews/reviews.module.js";
import { SearchModule } from "./modules/search/search.module.js";
import { UsersModule } from "./modules/users/users.module.js";
import { PrismaModule } from "./prisma/prisma.module.js";
import { QueuesModule } from "./queues/queues.module.js";
import { RateLimitModule } from "./rate-limit/rate-limit.module.js";
import { RedisModule } from "./redis/redis.module.js";

/**
 * One module per domain (CHECKLIST 9). Each module's file says what it owns and which
 * routes of the shared API contract it serves; src/modules/modules.spec.ts checks that
 * every contract route group has an owner here.
 */
export const DOMAIN_MODULES = [
  AuthModule,
  UsersModule,
  ProductsModule,
  AuthorsModule,
  GenresModule,
  SearchModule,
  CartModule,
  OrdersModule,
  PaymentsModule,
  InventoryModule,
  ReviewsModule,
  AdminModule,
  EventsModule,
];

@Module({
  // Global infrastructure first: the validated env (AppConfig), structured logs (pino),
  // the database and Redis clients, available to every domain module. Then the health
  // endpoints (contract health.*), the rate limits (a global guard) and the domains.
  imports: [
    ConfigModule,
    LoggingModule,
    PrismaModule,
    RedisModule,
    CacheModule,
    EmbeddingsModule,
    QueuesModule,
    MailModule,
    HealthModule,
    RateLimitModule,
    ...DOMAIN_MODULES,
  ],
  // Every Zod-DTO body, query and param is validated with its shared schema
  // (src/common/validation.ts) before a handler sees it, and every `@ZodResponse` body is
  // parsed through its response schema on the way out. Every error leaves in the
  // contract's error shape (src/common/exception.filter.ts).
  providers: [
    { provide: APP_PIPE, useClass: ValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
