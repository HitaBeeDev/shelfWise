import { HttpResponse } from "msw";

import { db, DEMO_ACCOUNTS, type MockUser, nextId } from "../db";
import {
  clearCookie,
  conflict,
  handle,
  issueAccessToken,
  issueSession,
  MockHttpError,
  notFound,
  REFRESH_COOKIE,
  setCookie,
  toAuthUser,
} from "../define";
import { mergeGuestCart } from "./cart";

/** Where the OAuth callback sends the browser afterwards. */
const WEB_ORIGIN = process.env.MOCK_WEB_ORIGIN ?? "http://localhost:3000";

const unauthorized = (message: string) => new MockHttpError(401, "Unauthorized", message);

function me(user: MockUser) {
  return {
    ...toAuthUser(user),
    googleLinked: user.googleLinked,
    hasPassword: user.password !== null,
  };
}

function requireUser(user: MockUser | null): MockUser {
  if (!user) throw unauthorized("Sign in to continue");
  return user;
}

export const authHandlers = [
  handle("auth.register", ({ body, cookies, headers }) => {
    if (db.users.some((u) => u.email === body.email)) {
      throw conflict("An account with this email already exists.", {
        fieldErrors: { email: ["An account with this email already exists."] },
      });
    }
    const user: MockUser = {
      id: nextId("usr"),
      email: body.email,
      name: body.name,
      role: "CUSTOMER",
      password: body.password,
      emailVerified: false,
      googleLinked: false,
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    mergeGuestCart(user.id, cookies, headers);
    return issueSession(user, headers);
  }),

  handle("auth.login", ({ body, cookies, headers }) => {
    const user = db.users.find((u) => u.email === body.email);
    if (!user || user.password !== body.password) {
      // Same message for both cases: no account enumeration.
      throw unauthorized("Wrong email or password.");
    }
    mergeGuestCart(user.id, cookies, headers);
    return issueSession(user, headers);
  }),

  // One shared guest here; the API gives every visitor a private copy.
  handle("auth.demo", ({ headers }) => {
    const guest = db.users.find((u) => u.email === DEMO_ACCOUNTS.guest.email);
    if (!guest) throw notFound("Demo user");
    return issueSession(guest, headers);
  }),
  handle("auth.resetDemo", ({ user }) => void requireUser(user)),

  handle("auth.refresh", ({ cookies, headers }) => {
    const sessionId = cookies[REFRESH_COOKIE];
    const userId = sessionId ? db.sessions.get(sessionId) : undefined;
    const user = db.users.find((u) => u.id === userId);
    if (!sessionId || !user) {
      clearCookie(headers, REFRESH_COOKIE, "/api/v1/auth");
      throw unauthorized("Session expired. Please sign in again.");
    }
    // Rotate: the old session id stops working, like the real refresh-token rotation.
    db.sessions.delete(sessionId);
    const rotated = nextId("ses");
    db.sessions.set(rotated, user.id);
    setCookie(headers, REFRESH_COOKIE, rotated, "/api/v1/auth");
    return { accessToken: issueAccessToken(user.id), user: toAuthUser(user) };
  }),

  handle("auth.logout", ({ cookies, headers }) => {
    const sessionId = cookies[REFRESH_COOKIE];
    if (sessionId) db.sessions.delete(sessionId);
    clearCookie(headers, REFRESH_COOKIE, "/api/v1/auth");
  }),

  handle("auth.logoutAll", ({ user, headers }) => {
    const u = requireUser(user);
    for (const [sid, uid] of db.sessions) if (uid === u.id) db.sessions.delete(sid);
    for (const [token, entry] of db.accessTokens) {
      if (entry.userId === u.id) db.accessTokens.delete(token);
    }
    clearCookie(headers, REFRESH_COOKIE, "/api/v1/auth");
  }),

  handle("auth.me", ({ user }) => me(requireUser(user))),

  // No real emails in the mock: any token verifies the newest unverified account, and a
  // token starting with "expired" shows the expired-link error.
  handle("auth.verifyEmail", ({ body }) => {
    if (body.token.startsWith("expired")) {
      throw new MockHttpError(400, "Bad Request", "This link has expired. Request a new one.");
    }
    const unverified = db.users.findLast((u) => !u.emailVerified);
    if (!unverified) return;
    unverified.emailVerified = true;
    // Guest orders join the account only now, once the email is proven to be theirs.
    // Linking at registration would let anyone see a stranger's orders by registering
    // that stranger's email address.
    for (const order of db.orders) {
      if (order.userId === null && order.email === unverified.email) order.userId = unverified.id;
    }
  }),

  handle("auth.resendVerification", () => undefined),
  handle("auth.forgotPassword", () => undefined),

  handle("auth.resetPassword", ({ body }) => {
    if (body.token.startsWith("expired")) {
      throw new MockHttpError(400, "Bad Request", "This link has expired. Request a new one.");
    }
  }),

  // Google: skip Google itself and sign the demo customer in.
  handle("auth.google", ({ request }) => {
    const callback = new URL("/api/v1/auth/google/callback", request.url);
    return HttpResponse.redirect(callback.toString(), 302);
  }),

  handle("auth.googleCallback", ({ headers }) => {
    const user = db.users.find((u) => u.email === DEMO_ACCOUNTS.customer.email);
    if (!user) throw notFound("Demo user");
    const sessionId = nextId("ses");
    db.sessions.set(sessionId, user.id);
    setCookie(headers, REFRESH_COOKIE, sessionId, "/api/v1/auth");
    headers.set("Location", `${WEB_ORIGIN}/account`);
    return new HttpResponse(null, { status: 302, headers });
  }),

  // Account

  handle("account.updateProfile", ({ user, body }) => {
    const u = requireUser(user);
    u.name = body.name;
    return me(u);
  }),

  handle("account.changePassword", ({ user, body }) => {
    const u = requireUser(user);
    if (u.password !== null && body.currentPassword !== u.password) {
      throw new MockHttpError(400, "Bad Request", "Current password is wrong.", {
        fieldErrors: { currentPassword: ["Current password is wrong."] },
      });
    }
    u.password = body.newPassword;
  }),

  handle("account.delete", ({ user, headers }) => {
    const u = requireUser(user);
    db.users = db.users.filter((x) => x.id !== u.id);
    // Orders stay for the books, but lose the link to the person (GDPR anonymization).
    for (const order of db.orders) {
      if (order.userId === u.id) {
        order.userId = null;
        order.email = `deleted-${order.id}@example.invalid`;
      }
    }
    clearCookie(headers, REFRESH_COOKIE, "/api/v1/auth");
  }),
];
