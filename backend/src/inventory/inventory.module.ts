import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InventoryItem } from "./inventory.entity";
import { InventoryBatch } from "./inventory-batch.entity";
import { ItemVariation } from "./item-variation.entity";
import { InventoryService } from "./inventory.service";
import { InventoryBatchService } from "./inventory-batch.service";
import { VariationService } from "./variation.service";
import { InventoryController } from "./inventory.controller";
import { OrganizationModule } from "../organization/organization.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([InventoryItem, InventoryBatch, ItemVariation]),
    OrganizationModule,
  ],
  controllers: [InventoryController],
  providers: [InventoryService, InventoryBatchService, VariationService],
  exports: [InventoryService, InventoryBatchService, VariationService],
})
export class InventoryModule {}
