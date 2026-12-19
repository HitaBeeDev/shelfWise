import { readFileSync } from "node:fs";

/*
 * The API only queues jobs and the worker never listens on a port. A BullMQ Worker in the
 * API would run captures and expiries on every API instance.
 */
const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");

describe("API / worker split", () => {
  const main = read("./main.ts");
  const worker = read("./worker.ts") + read("./worker-app.ts");

  it("the API listens and never starts a processor", () => {
    expect(main).toMatch(/NestFactory\.create\(/);
    expect(main).toMatch(/app\.listen\(/);
    expect(main).not.toMatch(/worker-app|startProcessors|\.start\(\)|new Worker\b/);
    // The one exception, for a host without a worker: opt-in, and never a BullMQ Worker.
    expect(main).toMatch(/if \(env\.JOBS_INLINE\) \(await import\("\.\/inline-worker\.js"\)\)/);
    expect(read("./inline-worker.ts")).not.toMatch(/startProcessors|new Worker\b|\.start\(\)/);
  });

  it("the worker is an application context with the same AppModule, and never listens", () => {
    expect(worker).toMatch(/NestFactory\.createApplicationContext\(AppModule/);
    expect(worker).not.toMatch(/NestFactory\.create\(|\.listen\(|configureApp/);
    expect(worker).toMatch(/startProcessors\(app\)/);
  });
});
