/** A JWT-shaped token expiring at `expMs` (the signature doesn't matter to the client). */
export function jwt(expMs: number, id = "x"): string {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return `${part({ alg: "HS256" })}.${part({ sub: id, exp: Math.floor(expMs / 1000) })}.sig`;
}

export const subjectOf = (token: string) =>
  (JSON.parse(atob(token.split(".")[1]!)) as { sub: string }).sub;
