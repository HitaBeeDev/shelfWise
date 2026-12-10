import { ApiError } from "@/lib/api-error";

/** A local fake so the demo works without an API: one field error, one server failure. */
export async function fakeRegister(values: { email: string; password: string }) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (values.email === "taken@shelfwise.test") {
    throw new ApiError({
      statusCode: 409,
      error: "Conflict",
      message: "Validation failed",
      details: { fieldErrors: { email: ["An account with this email already exists."] } },
      requestId: "req_demo_409",
    });
  }
  if (values.password === "fail-on-server") {
    throw new ApiError({
      statusCode: 500,
      error: "Internal Server Error",
      message: "We couldn't create your account. Please try again.",
      requestId: "req_demo_500",
    });
  }
}
