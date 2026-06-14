import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";
import { Sale } from "../sale/sale.entity";
import { SaleItem } from "../sale/sale-item.entity";
import { Purchase } from "../purchase/purchase.entity";
import { PurchaseItem } from "../purchase/purchase-item.entity";
import { InventoryItem } from "../inventory/inventory.entity";
import { Customer } from "../customer/customer.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Sale,
      SaleItem,
      Purchase,
      PurchaseItem,
      InventoryItem,
      Customer,
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
