import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ReportsService } from "./reports.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";

@Controller("api/reports")
@UseGuards(JwtAuthGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get("profit-loss")
  getProfitLoss(
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("warehouseId") warehouseId?: string,
  ) {
    return this.reportsService.getProfitLoss({
      from,
      to,
      warehouseId: warehouseId ? parseInt(warehouseId) : undefined,
    });
  }

  @Get("sales")
  getSalesReport(
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("warehouseId") warehouseId?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.reportsService.getSalesReport({
      from,
      to,
      warehouseId: warehouseId ? parseInt(warehouseId) : undefined,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
  }

  @Get("purchases")
  getPurchasesReport(
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("warehouseId") warehouseId?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.reportsService.getPurchasesReport({
      from,
      to,
      warehouseId: warehouseId ? parseInt(warehouseId) : undefined,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
  }

  @Get("ledger")
  getLedger(
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.reportsService.getLedger({
      from,
      to,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
  }

  @Get("customer-ledger")
  getCustomerLedger(
    @Query("customerId") customerId?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.reportsService.getCustomerLedger({
      customerId: customerId ? parseInt(customerId) : undefined,
      from,
      to,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
  }

  @Get("item-ledger")
  getItemLedger(
    @Query("itemId") itemId?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.reportsService.getItemLedger({
      itemId: itemId ? parseInt(itemId) : undefined,
      from,
      to,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 20,
    });
  }

  @Get("summary")
  getSummary() {
    return this.reportsService.getSummary();
  }
}
