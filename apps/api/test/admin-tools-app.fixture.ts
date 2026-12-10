import { randomUUID } from "node:crypto";

import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/app.setup.js";
import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import { loadConfig } from "../src/config/config.module.js";
import { OpenLibraryClient } from "../src/modules/open-library/open-library.client.js";
import { InventoryQueue } from "../src/queues/inventory.queue.js";
import { signedInAs } from "./setup/sign-in.js";

export async function startAdminToolsApp(
  openLibrary: Map<string, unknown>,
  requested: string[],
  checks: string[][],
  invalidated: string[][],
  getRole: () => "ADMIN" | "CUSTOMER",
) {
  const module = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(OpenLibraryClient)
    .useValue({
      getJson: (path: string) => {
        requested.push(path);
        const answer = openLibrary.get(path);
        if (answer instanceof Error) return Promise.reject(answer);
        return Promise.resolve(answer ?? null);
      },
    })
    .overrideProvider(InventoryQueue)
    .useValue({
      enqueueStockCheck: (ids: string[]) => (checks.push([...ids]), Promise.resolve()),
    })
    .overrideProvider(CacheInvalidationService)
    .useValue({
      invalidate: (tags: string[]) => (invalidated.push([...tags]), Promise.resolve()),
    })
    .compile();
  const app = module.createNestApplication<INestApplication<App>>();
  app.use(signedInAs(app, () => ({ id: randomUUID(), role: getRole() })));
  configureApp(app, loadConfig().env);
  await app.init();
  return app;
}
