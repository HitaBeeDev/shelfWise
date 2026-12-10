import { defaultLogLevel, pinoHttpOptions } from "./logging.js";

describe("log level", () => {
  it("is debug locally, silent in tests, info in production, unless LOG_LEVEL says otherwise", () => {
    expect(defaultLogLevel({ NODE_ENV: "development" })).toBe("debug");
    expect(defaultLogLevel({ NODE_ENV: "test" })).toBe("silent");
    expect(defaultLogLevel({ NODE_ENV: "production" })).toBe("info");
    expect(defaultLogLevel({ NODE_ENV: "production", LOG_LEVEL: "warn" })).toBe("warn");
  });

  it("pretty-prints only in development", () => {
    expect(pinoHttpOptions({ NODE_ENV: "development" }).transport).toMatchObject({
      target: "pino-pretty",
    });
    expect(pinoHttpOptions({ NODE_ENV: "production" }).transport).toBeUndefined();
  });
});
