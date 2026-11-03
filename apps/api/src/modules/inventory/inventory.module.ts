import { Module } from "@nestjs/common";

/**
 * Stock: reservation on authorisation with conditional updates (no overselling), release on cancel/expiry, low-stock alerts. Its admin screens are routed through admin.
 *
 * Contract routes: admin inventory routes, via AdminModule.
 */
@Module({})
export class InventoryModule {}
