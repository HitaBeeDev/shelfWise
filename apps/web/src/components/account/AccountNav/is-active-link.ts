import { routes } from "@/lib/routes";

export function isActiveLink(href: string, pathname: string): boolean {
  return href === routes.account() ? pathname === href : pathname.startsWith(href);
}
