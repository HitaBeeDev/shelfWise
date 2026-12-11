import {
  buildPath,
  type Contract,
  contract,
  type EndpointBody,
  type EndpointDef,
  type EndpointName,
  type EndpointQuery,
  type EndpointResponse,
  type PathParams,
} from "@shelfwise/shared";
import type { z } from "zod";

import { api } from "./api";
import { ApiRequestOptions } from "./api.types";

export type EndpointOptions<N extends EndpointName> = {
  signal?: AbortSignal;
} & (keyof PathParams<Contract[N]["path"]> extends never
  ? { params?: undefined }
  : { params: PathParams<Contract[N]["path"]> }) &
  ([EndpointQuery<N>] extends [never] ? { query?: undefined } : { query?: EndpointQuery<N> }) &
  ([EndpointBody<N>] extends [never] ? { body?: undefined } : { body: EndpointBody<N> });

/**
 * Code can only call routes that exist in the contract.
 */
export function endpoint<N extends EndpointName>(
  name: N,
  // The options argument is optional only when nothing in it is required.
  ...[options]: Record<never, never> extends EndpointOptions<N>
    ? [EndpointOptions<N>?]
    : [EndpointOptions<N>]
): Promise<EndpointResponse<N>> {
  const def: EndpointDef = contract[name];
  const { params, query, body, signal } = (options ?? {}) as {
    params?: Record<string, string>;
    query?: ApiRequestOptions<z.ZodType>["query"];
    body?: unknown;
    signal?: AbortSignal;
  };
  return api(buildPath(def.path, params ?? {}), {
    method: def.method,
    query,
    body,
    signal,
    schema: typeof def.response === "object" && def.response !== null ? def.response : undefined,
    auth: def.auth !== "public",
  }) as Promise<EndpointResponse<N>>;
}
