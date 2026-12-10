import { BadRequestException, ConflictException } from "@nestjs/common";

/** A 400 or 409 in the shape forms show next to the field it names. */
export function fieldError(
  status: 400 | 409,
  field: string,
  message: string,
): BadRequestException | ConflictException {
  const body = {
    statusCode: status,
    error: status === 400 ? "Bad Request" : "Conflict",
    message,
    details: { fieldErrors: { [field]: [message] } },
  };
  return status === 400 ? new BadRequestException(body) : new ConflictException(body);
}
