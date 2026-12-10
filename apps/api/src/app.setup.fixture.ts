import { Controller, Get, HttpCode, INestApplication, Post } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import type { App } from "supertest/types.js";

import { configureApp } from "./app.setup.js";

export const WEB = "https://shelfwise.example";
export const STAGING = "https://staging.shelfwise.example";

@Controller("payments")
class PaymentsProbe {
  @Post("webhook")
  @HttpCode(200)
  webhook() {
    return { received: true };
  }
}

@Controller("books")
class BooksProbe {
  @Get()
  list() {
    return [];
  }
}

export function setup() {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [PaymentsProbe, BooksProbe],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app, { WEB_ORIGIN: [WEB, STAGING] });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();

  return {
    server,
  };
}
