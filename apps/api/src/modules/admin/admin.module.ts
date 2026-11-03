import { Module } from "@nestjs/common";

/**
 * The admin panel's API: dashboard KPIs, orders, books, authors, inventory, customers, search insights. Admin-only; delegates to the domain modules.
 *
 * Contract routes: admin.*.
 */
@Module({})
export class AdminModule {}
