import { Prisma } from "../generated/prisma/client.js";

/** A unique constraint refused the write: usually a concurrent request got there first. */
export function isUniqueViolation(error: unknown): error is Prisma.PrismaClientKnownRequestError {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

/** A row the write points at is gone: usually a concurrent request deleted it. */
export function isForeignKeyViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
}
