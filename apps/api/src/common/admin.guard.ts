import { type CanActivate, Injectable, UnauthorizedException } from "@nestjs/common";

/**
 * Admin routes deny by default (CHECKLIST 10.3). Until JwtAuthGuard + RolesGuard exist
 * (Phase 10) there is no way to tell an admin apart, so every request is refused; the
 * routes are wired and tested through their services. Phase 10 swaps this guard for
 * `@UseGuards(JwtAuthGuard, RolesGuard) @Roles("ADMIN")`.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(): boolean {
    throw new UnauthorizedException("Sign in as an admin.");
  }
}
