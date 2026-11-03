import { cliDatabaseUrl, isLocalDatabaseUrl } from "../../scripts/local-database.ts";

/**
 * The public demo accounts (DEMO_ACCOUNTS, documented in docs/DATABASE.md) can sign in
 * only where that is intended: the local database, or a deployment that sets
 * SEED_DEMO_ACCOUNTS=true (the public demo). Anywhere else, or with
 * SEED_DEMO_ACCOUNTS=false, their password is removed, so credentials published in the
 * README can never open a real deployment.
 */
export function demoAccountsEnabled(env: NodeJS.ProcessEnv): boolean {
  if (env.SEED_DEMO_ACCOUNTS === "false") return false;
  return env.SEED_DEMO_ACCOUNTS === "true" || isLocalDatabaseUrl(cliDatabaseUrl(env));
}
