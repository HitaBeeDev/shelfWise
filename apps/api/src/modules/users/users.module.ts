import { Module } from "@nestjs/common";

/**
 * The signed-in user's own account: profile, password change, account deletion. Users are created by auth.
 *
 * Contract routes: account.*.
 */
@Module({})
export class UsersModule {}
