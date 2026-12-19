import { db, DEMO_ACCOUNTS, type MockUser, nextId, resetVisitorData } from "../db";
import {
  clearCookie,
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

const unauthorized = (message: string) => new MockHttpError(401, "Unauthorized", message);

function me(user: MockUser) {
  return {
    ...toAuthUser(user),
    hasPassword: user.password !== null,
  };
}

function requireUser(user: MockUser | null): MockUser {
  if (!user) throw unauthorized("Sign in to continue");
  return user;
}

export const authHandlers = [
  handle("auth.login", ({ body, cookies, headers }) => {
    const user = db.users.find((u) => u.email === body.email);
    if (!user || user.password !== body.password) {
      // Same message for both cases: no account enumeration.
      throw unauthorized("Wrong email or password.");
    }
    mergeGuestCart(user.id, cookies, headers);
    return issueSession(user, headers);
  }),

  // One guest here: in the hosted demo every browser has its own shop. The API gives every
  // visitor a private copy.
  handle("auth.demo", ({ cookies, headers }) => {
    const guest = db.users.find((u) => u.email === DEMO_ACCOUNTS.guest.email);
    if (!guest) throw notFound("Demo user");
    mergeGuestCart(guest.id, cookies, headers);
    return issueSession(guest, headers);
  }),
  handle("auth.resetDemo", ({ user }) => {
    requireUser(user);
    resetVisitorData();
  }),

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
