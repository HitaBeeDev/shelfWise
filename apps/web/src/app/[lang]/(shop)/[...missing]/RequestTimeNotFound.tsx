import { notFound } from "next/navigation";
import { connection } from "next/server";

export async function RequestTimeNotFound(): Promise<never> {
  await connection();
  notFound();
}
