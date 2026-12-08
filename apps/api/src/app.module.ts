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
 * One module per domain. modules.spec.ts checks every contract route group has an owner here.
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
  // Requests and `@ZodResponse` bodies are validated against the shared schemas, and every
  // error leaves in the contract's error shape.
  providers: [
    { provide: APP_PIPE, useClass: ValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
