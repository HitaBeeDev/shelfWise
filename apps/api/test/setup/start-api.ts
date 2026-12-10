import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { AppModule } from "../../src/app.module.js";
import { configureApp } from "../../src/app.setup.js";
import { loadConfig } from "../../src/config/config.module.js";
import { signedInAs } from "./sign-in.js";

export async function startApi(currentUser?: Parameters<typeof signedInAs>[1]) {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = module.createNestApplication<INestApplication<App>>();
  if (currentUser) app.use(signedInAs(app, currentUser));
  configureApp(app, loadConfig().env);
  await app.init();
  return app;
}
