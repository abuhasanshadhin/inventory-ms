import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { StockAdjustment } from "./stock-adjustment.entity";
import { InventoryItem } from "../inventory/inventory.entity";
import { StockAdjustmentService } from "./stock-adjustment.service";
import { StockAdjustmentController } from "./stock-adjustment.controller";
import { OrganizationModule } from "../organization/organization.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([StockAdjustment, InventoryItem]),
    OrganizationModule,
  ],
  controllers: [StockAdjustmentController],
  providers: [StockAdjustmentService],
  exports: [StockAdjustmentService],
})
export class StockAdjustmentModule {}
