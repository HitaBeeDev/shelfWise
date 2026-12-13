import { randomBytes } from "node:crypto";

import { ConflictException, Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { hash, verify } from "@node-rs/argon2";
import { DEMO_ACCOUNTS, type LoginInput, type RegisterInput } from "@shelfwise/shared";

import { PrismaService } from "../../prisma/prisma.service.js";
import { isUniqueViolation } from "../../prisma/prisma-errors.js";
import { isDemoAddress } from "../demo/demo-address.js";
import { AuthSessions, type SignedIn } from "./auth-sessions.js";
import { USER_SELECT, type UserRow } from "./auth-user.js";
import { EmailVerificationService } from "./email-verification.service.js";

export const WRONG_CREDENTIALS = "Wrong email or password.";
export const EMAIL_TAKEN = "An account with this email already exists. Sign in instead.";

/**
 * Verified against when no account matches, so a wrong email takes as long as a wrong
 * password and timing can't enumerate accounts.
 */
const DUMMY_HASH = hash(randomBytes(32).toString("base64url"));

@Injectable()
export class AuthService {
  private readonly log = new Logger("Auth");

  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: AuthSessions,
    private readonly verification: EmailVerificationService,
  ) {}

  async register(input: RegisterInput): Promise<SignedIn> {
    if (isDemoAddress(input.email)) throw new ConflictException(EMAIL_TAKEN);
    const passwordHash = await hash(input.password);
    let user: UserRow;
    try {
      user = await this.prisma.user.create({
        data: { email: input.email, name: input.name, passwordHash },
        select: USER_SELECT,
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(EMAIL_TAKEN);
      }
      throw error;
    }
    await this.verification.sendVerification(user.id).catch((error: unknown) => {
      this.log.warn(`Verification email for user ${user.id} not queued: ${String(error)}`);
    });
    return this.sessions.signIn(user);
  }

  async login(input: LoginInput): Promise<SignedIn> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      select: { ...USER_SELECT, passwordHash: true },
    });
    const ok = await verify(user?.passwordHash ?? (await DUMMY_HASH), input.password);
    if (!user?.passwordHash || !ok) throw new UnauthorizedException(WRONG_CREDENTIALS);
    return user.email === DEMO_ACCOUNTS.guest.email
      ? this.sessions.startDemo()
      : this.sessions.signIn(user);
  }
}
