import { createHash, randomBytes } from "node:crypto";

import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { hash, verify } from "@node-rs/argon2";
import {
  type AuthResponse,
  type AuthUser,
  EMAIL_VERIFICATION_TTL_HOURS,
  type LoginInput,
  type Me,
  type RegisterInput,
} from "@shelfwise/shared";

import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { EMAIL_JOBS, EmailQueue } from "../../queues/email.queue.js";
import { AccessTokens } from "./access-tokens.js";
import type { GoogleProfile } from "./google-oauth.js";
import { SessionStore } from "./session-store.js";

export const WRONG_CREDENTIALS = "Wrong email or password.";
export const EMAIL_TAKEN = "An account with this email already exists. Sign in instead.";
export const BAD_LINK = "This link is invalid or has expired. Ask for a new one.";

/**
 * Verified against when no account matches, so a wrong email takes as long as a wrong
 * password and timing can't enumerate accounts.
 */
const DUMMY_HASH = hash(randomBytes(32).toString("base64url"));

const USER_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  emailVerifiedAt: true,
} as const;
type UserRow = Prisma.UserGetPayload<{ select: typeof USER_SELECT }>;

const toAuthUser = (u: UserRow): AuthUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  emailVerified: u.emailVerifiedAt !== null,
});

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

/**
 * "link": linking to a password account with an unconfirmed address could hand an unproven
 * account to whoever made it.
 */
export class GoogleAccountError extends Error {
  constructor(readonly reason: "unverified" | "link") {
    super(`Google sign-in refused: ${reason}`);
  }
}

export interface SignedIn {
  body: AuthResponse;
  refreshToken: string;
}

/**
 */
@Injectable()
export class AuthService {
  private readonly log = new Logger("Auth");

  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionStore,
    private readonly tokens: AccessTokens,
    private readonly emails: EmailQueue,
  ) {}

  async register(input: RegisterInput): Promise<SignedIn> {
    const passwordHash = await hash(input.password);
    let user: UserRow;
    try {
      user = await this.prisma.user.create({
        data: { email: input.email, name: input.name, passwordHash },
        select: USER_SELECT,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException(EMAIL_TAKEN);
      }
      throw error;
    }
    await this.sendVerification(user.id).catch((error: unknown) => {
      this.log.warn(`Verification email for user ${user.id} not queued: ${String(error)}`);
    });
    return this.signIn(user);
  }

  async login(input: LoginInput): Promise<SignedIn> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { ...USER_SELECT, passwordHash: true },
    });
    const ok = await verify(user?.passwordHash ?? (await DUMMY_HASH), input.password);
    if (!user?.passwordHash || !ok) throw new UnauthorizedException(WRONG_CREDENTIALS);
    return this.signIn(user);
  }

  /**
   * Matches by Google's user id first, so a changed Gmail address still finds the account.
   * Otherwise only a verified address on both sides links accounts.
   */
  async googleSignIn(profile: GoogleProfile): Promise<SignedIn> {
    const linked = await this.prisma.account.findUnique({
      where: {
        provider_providerAccountId: { provider: "GOOGLE", providerAccountId: profile.sub },
      },
      select: { user: { select: USER_SELECT } },
    });
    if (linked) return this.signIn(linked.user);
    if (!profile.emailVerified) throw new GoogleAccountError("unverified");

    const existing = await this.prisma.user.findUnique({
      where: { email: profile.email },
      select: USER_SELECT,
    });
    if (existing) {
      if (existing.emailVerifiedAt === null) throw new GoogleAccountError("link");
      await this.prisma.account.create({
        data: { userId: existing.id, provider: "GOOGLE", providerAccountId: profile.sub },
        select: { id: true },
      });
      return this.signIn(existing);
    }

    const user = await this.prisma.user.create({
      data: {
        email: profile.email,
        name: profile.name,
        emailVerifiedAt: new Date(),
        accounts: { create: { provider: "GOOGLE", providerAccountId: profile.sub } },
      },
      select: USER_SELECT,
    });
    return this.signIn(user);
  }

  async refresh(refreshToken: string | undefined): Promise<SignedIn> {
    if (!refreshToken) throw new UnauthorizedException("Not signed in.");
    const rotated = await this.sessions.rotate(refreshToken);
    if (!rotated.ok) throw new UnauthorizedException("Your session ended. Sign in again.");
    const user = await this.prisma.user.findUnique({
      where: { id: rotated.userId },
      select: USER_SELECT,
    });
    if (!user) {
      await this.sessions.revokeAll(rotated.userId);
      throw new UnauthorizedException("Your session ended. Sign in again.");
    }
    return {
      body: {
        accessToken: await this.tokens.sign({ userId: user.id, role: user.role }),
        user: toAuthUser(user),
      },
      refreshToken: rotated.refreshToken,
    };
  }

  logout(refreshToken: string | undefined): Promise<void> {
    return refreshToken ? this.sessions.revoke(refreshToken) : Promise.resolve();
  }

  async logoutAll(userId: string): Promise<void> {
    await this.sessions.revokeAll(userId);
  }

  async me(userId: string): Promise<Me> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...USER_SELECT,
        passwordHash: true,
        _count: { select: { accounts: true } },
      },
    });
    if (!user) throw new UnauthorizedException("Your session ended. Sign in again.");
    return {
      ...toAuthUser(user),
      googleLinked: user._count.accounts > 0,
      hasPassword: user.passwordHash !== null,
    };
  }

  /**
   * A second click is a harmless 400.
   */
  async verifyEmail(token: string): Promise<void> {
    const row = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash: sha256(token) },
      select: { userId: true, expiresAt: true },
    });
    // Not 401: the web client answers a 401 by refreshing the session and retrying.
    if (!row || row.expiresAt <= new Date()) throw new BadRequestException(BAD_LINK);
    await this.prisma.$transaction([
      this.prisma.user.updateMany({
        where: { id: row.userId, emailVerifiedAt: null },
        data: { emailVerifiedAt: new Date() },
      }),
      this.prisma.emailVerificationToken.deleteMany({ where: { userId: row.userId } }),
    ]);
  }

  async resendVerification(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { emailVerifiedAt: true },
    });
    if (!user || user.emailVerifiedAt) return;
    await this.sendVerification(userId);
  }

  /**
   * Only the token's hash is stored; the raw token exists only in the email job.
   */
  private async sendVerification(userId: string): Promise<void> {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + EMAIL_VERIFICATION_TTL_HOURS * 3_600_000);
    await this.prisma.$transaction([
      this.prisma.emailVerificationToken.deleteMany({ where: { userId } }),
      this.prisma.emailVerificationToken.create({
        data: { userId, tokenHash: sha256(token), expiresAt },
        select: { id: true },
      }),
    ]);
    await this.emails.enqueueAccountEmail(EMAIL_JOBS.verifyEmail, {
      userId,
      token,
      expiresAt: expiresAt.toISOString(),
    });
  }

  private async signIn(user: UserRow): Promise<SignedIn> {
    const { refreshToken } = await this.sessions.create(user.id);
    const accessToken = await this.tokens.sign({ userId: user.id, role: user.role });
    return { body: { accessToken, user: toAuthUser(user) }, refreshToken };
  }
}
