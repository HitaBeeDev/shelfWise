/**
 * The compiled module from dist/ (what Node can run: the source has decorators), typed
 * from its source so type-checking and lint work before a build, e.g. in CI.
 */
export const fromDist = <T>(path: string) =>
  import(new URL(`../../dist/${path}`, import.meta.url).href) as Promise<T>;

/** The whole API without HTTP. */
export async function bootAppContext() {
  const { NestFactory } = await import("@nestjs/core");
  const { AppModule } = await fromDist<typeof import("../../src/app.module.ts")>("app.module.js");
  return NestFactory.createApplicationContext(AppModule, { logger: ["error", "warn"] });
}
