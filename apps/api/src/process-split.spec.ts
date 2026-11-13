import { readFileSync } from "node:fs";

/*
 * ★ Two processes from one codebase (CHECKLIST 15): the API serves HTTP and only *queues*
 * jobs; the worker runs the processors and never listens on a port. These fail when
 * either one starts doing the other's job (e.g. the API starting a BullMQ Worker, which
 * would run captures and expiries on every API instance).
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
  });

  it("the worker is an application context with the same AppModule, and never listens", () => {
    expect(worker).toMatch(/NestFactory\.createApplicationContext\(AppModule/);
    expect(worker).not.toMatch(/NestFactory\.create\(|\.listen\(|configureApp/);
    expect(worker).toMatch(/startProcessors\(app\)/);
  });
});
