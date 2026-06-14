import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { InventoryModule } from "./inventory/inventory.module";
import { CategoryModule } from "./category/category.module";
import { SupplierModule } from "./supplier/supplier.module";
import { AuthModule } from "./auth/auth.module";
import { PurchaseModule } from "./purchase/purchase.module";
import { SaleModule } from "./sale/sale.module";
import { CustomerModule } from "./customer/customer.module";
import { StockAdjustmentModule } from "./stock-adjustment/stock-adjustment.module";
import { OrganizationModule } from "./organization/organization.module";
import { PaymentModule } from "./payment/payment.module";
import { WarehouseModule } from "./warehouse/warehouse.module";
import { ReportsModule } from "./reports/reports.module";
import { EventsModule } from "./websocket/events.module";

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: "postgres",
      host: process.env.DB_HOST || "localhost",
      port: parseInt(process.env.DB_PORT || "5432"),
      username: process.env.DB_USERNAME || "inventory",
      password: process.env.DB_PASSWORD || "inventory",
      database: process.env.DB_NAME || "inventory",
      entities: [__dirname + "/**/*.entity{.ts,.js}"],
      synchronize: true,
    }),
    EventsModule,
    AuthModule,
    OrganizationModule,
    InventoryModule,
    CategoryModule,
    SupplierModule,
    CustomerModule,
    PurchaseModule,
    SaleModule,
    StockAdjustmentModule,
    PaymentModule,
    WarehouseModule,
    ReportsModule,
  ],
})
export class AppModule {}
