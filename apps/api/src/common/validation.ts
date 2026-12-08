import { BadRequestException, HttpStatus, type PipeTransform, type Type } from "@nestjs/common";
import {
  type Contract,
  contract,
  type EndpointName,
  plainErrorMessages,
  type ValidationErrorDetails,
} from "@shelfwise/shared";
import { createZodDto, createZodValidationPipe } from "nestjs-zod";
import { z } from "zod";

/*
 * Bodies and queries are parsed with the same shared schemas the web forms run, so browser
 * and server can't disagree on what's valid.
 */

z.config({ customError: plainErrorMessages });

/**
 * Groups issues by dot path, the paths React Hook Form uses. Issues about the whole input
 * go in `formErrors`.
 */
export function validationErrorDetails(error: z.ZodError): ValidationErrorDetails {
  const fieldErrors: Record<string, string[]> = {};
  const formErrors: string[] = [];
  for (const issue of error.issues) {
    const path = issue.path.map(String).join(".");
    if (path === "") formErrors.push(issue.message);
    else (fieldErrors[path] ??= []).push(issue.message);
  }
  return formErrors.length > 0 ? { fieldErrors, formErrors } : { fieldErrors };
}

export class RequestValidationException extends BadRequestException {
  constructor(readonly zodError: z.ZodError) {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: "Bad Request",
      message: "Some fields need attention.",
      details: validationErrorDetails(zodError),
    });
  }
}

/**
 * Parameters without a Zod DTO pass through untouched.
 */
export const ValidationPipe: Type<PipeTransform> = createZodValidationPipe({
  // Anything other than a ZodError (a bug in a transform) stays a 500.
  createValidationException: (error) =>
    error instanceof z.ZodError
      ? new RequestValidationException(error)
      : error instanceof Error
        ? error
        : new Error(String(error)),
});

type WithBody = {
  [N in EndpointName]: Contract[N] extends { body: z.ZodType } ? N : never;
}[EndpointName];
type WithQuery = {
  [N in EndpointName]: Contract[N] extends { query: z.ZodType } ? N : never;
}[EndpointName];
type BodySchema<N extends WithBody> = Contract[N] extends { body: infer S extends z.ZodType }
  ? S
  : never;
type QuerySchema<N extends WithQuery> = Contract[N] extends { query: infer S extends z.ZodType }
  ? S
  : never;

/**
 * `class RegisterBody extends BodyDto("auth.register") {}`. Only endpoints with a body are
 * accepted, so a handler can't validate against the wrong schema.
 */
export function BodyDto<N extends WithBody>(name: N) {
  return createZodDto((contract[name] as { body: z.ZodType }).body as BodySchema<N>);
}

export function QueryDto<N extends WithQuery>(name: N) {
  return createZodDto((contract[name] as { query: z.ZodType }).query as QuerySchema<N>);
}

type WithResponse = {
  [N in EndpointName]: Contract[N]["response"] extends z.ZodType ? N : never;
}[EndpointName];
type ResponseSchema<N extends WithResponse> = Contract[N]["response"] extends infer S extends
  z.ZodType
  ? S
  : never;

/**
 * For `@ZodResponse`. Responses are parsed through it, which strips unknown fields such as
 * `passwordHash`.
 */
export function ResponseDto<N extends WithResponse>(name: N) {
  return createZodDto((contract[name] as { response: z.ZodType }).response as ResponseSchema<N>);
}
