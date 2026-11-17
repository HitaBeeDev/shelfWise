import { Injectable } from "@nestjs/common";
import type { CustomerRow, PageQuery, Paginated } from "@shelfwise/shared";

import { pageInfoFor, pageWindow } from "../../common/pagination.js";
import { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { REVENUE_STATUSES } from "./admin-dashboard.service.js";

const revenueStatuses = Prisma.join(
  REVENUE_STATUSES.map((status) => Prisma.sql`${status}::order_status`),
);

/**
 * ★ `GET /admin/customers`: customer accounts (not admins) by lifetime value, highest
 * first. Counted in one query, so the sort covers every customer, not just one page.
 * - `orderCount`: every order on the account, whatever its status.
 * - `lifetimeValueCents`: orders PAID and later (refunds don't count), like revenue.
 * - `lastOrderNumber`: the newest order's. Guest orders with the same email aren't the
 *   account's (anyone can type an email at checkout), as in "My orders".
 * - `q`: part of the name or email, any case.
 */
@Injectable()
export class AdminCustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PageQuery & { q?: string }): Promise<Paginated<CustomerRow>> {
    const like = query.q ? `%${escapeLike(query.q)}%` : null;
    const match = like
      ? Prisma.sql`AND (u.name ILIKE ${like} OR u.email ILIKE ${like})`
      : Prisma.empty;

    const [{ total }] = (await this.prisma.$queryRaw<{ total: bigint }[]>`
      SELECT COUNT(*) AS total FROM users u WHERE u.role = 'CUSTOMER' ${match}
    `) as [{ total: bigint }];
    const pageInfo = pageInfoFor(query, Number(total));
    if (query.page > pageInfo.totalPages) return { items: [], pageInfo };

    const { skip, take } = pageWindow(query);
    const rows = await this.prisma.$queryRaw<
      {
        id: string;
        name: string;
        email: string;
        created_at: Date;
        order_count: bigint;
        lifetime_value: bigint;
        last_order_number: string | null;
      }[]
    >`
      SELECT u.id, u.name, u.email, u.created_at,
             COUNT(o.id) AS order_count,
             COALESCE(SUM(o.total_cents) FILTER (WHERE o.status IN (${revenueStatuses})), 0)
               AS lifetime_value,
             (ARRAY_AGG(o.number ORDER BY o.created_at DESC, o.id DESC)
               FILTER (WHERE o.id IS NOT NULL))[1] AS last_order_number
      FROM users u
      LEFT JOIN orders o ON o.user_id = u.id
      WHERE u.role = 'CUSTOMER' ${match}
      GROUP BY u.id
      ORDER BY lifetime_value DESC, u.created_at DESC, u.id
      OFFSET ${skip} LIMIT ${take}
    `;
    return {
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        orderCount: Number(r.order_count),
        lifetimeValueCents: Number(r.lifetime_value),
        lastOrderNumber: r.last_order_number,
        createdAt: r.created_at.toISOString(),
      })),
      pageInfo,
    };
  }
}

/** `%`, `_` and `\` typed in the search box match themselves, not "anything". */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}
