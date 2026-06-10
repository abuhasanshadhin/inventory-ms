import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Sale } from "./sale.entity";
import { SaleItem } from "./sale-item.entity";
import { InventoryItem } from "../inventory/inventory.entity";
import { InventoryBatch } from "../inventory/inventory-batch.entity";
import { ItemVariation } from "../inventory/item-variation.entity";
import { Customer } from "../customer/customer.entity";
import { SaleService } from "./sale.service";
import { SaleController } from "./sale.controller";
import { InventoryBatchService } from "../inventory/inventory-batch.service";
import { VariationService } from "../inventory/variation.service";
import { CustomerService } from "../customer/customer.service";
import { OrganizationModule } from "../organization/organization.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Sale,
      SaleItem,
      InventoryItem,
      InventoryBatch,
      ItemVariation,
      Customer,
    ]),
    OrganizationModule,
  ],
  controllers: [SaleController],
  providers: [
    SaleService,
    InventoryBatchService,
    VariationService,
    CustomerService,
  ],
  exports: [SaleService],
})
export class SaleModule {}
