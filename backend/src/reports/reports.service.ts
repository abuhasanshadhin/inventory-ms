import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, Between, LessThanOrEqual, MoreThanOrEqual } from "typeorm";
import { Sale } from "../sale/sale.entity";
import { SaleItem } from "../sale/sale-item.entity";
import { Purchase } from "../purchase/purchase.entity";
import { PurchaseItem } from "../purchase/purchase-item.entity";
import { InventoryItem } from "../inventory/inventory.entity";
import { Customer } from "../customer/customer.entity";

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Sale) private saleRepo: Repository<Sale>,
    @InjectRepository(SaleItem) private saleItemRepo: Repository<SaleItem>,
    @InjectRepository(Purchase) private purchaseRepo: Repository<Purchase>,
    @InjectRepository(PurchaseItem) private purchaseItemRepo: Repository<PurchaseItem>,
    @InjectRepository(InventoryItem) private inventoryRepo: Repository<InventoryItem>,
    @InjectRepository(Customer) private customerRepo: Repository<Customer>,
  ) {}

  private parseDateRange(from?: string, to?: string) {
    const startDate = from ? new Date(from) : new Date(new Date().setDate(new Date().getDate() - 30));
    const endDate = to ? new Date(to + "T23:59:59.999Z") : new Date();
    return { startDate, endDate };
  }

  async getSummary() {
    const totalSales = await this.saleRepo
      .createQueryBuilder("sale")
      .select("COALESCE(SUM(sale.totalAmount), 0)", "total")
      .getRawOne();

    const totalPurchases = await this.purchaseRepo
      .createQueryBuilder("purchase")
      .select("COALESCE(SUM(purchase.totalAmount), 0)", "total")
      .getRawOne();

    const totalProducts = await this.inventoryRepo.count();
    const totalCustomers = await this.customerRepo.count();

    const recentSales = await this.saleRepo
      .createQueryBuilder("sale")
      .select("COALESCE(SUM(sale.totalAmount), 0)", "total")
      .where("sale.createdAt >= :date", {
        date: new Date(new Date().setDate(new Date().getDate() - 30)),
      })
      .getRawOne();

    const recentPurchases = await this.purchaseRepo
      .createQueryBuilder("purchase")
      .select("COALESCE(SUM(purchase.totalAmount), 0)", "total")
      .where("purchase.createdAt >= :date", {
        date: new Date(new Date().setDate(new Date().getDate() - 30)),
      })
      .getRawOne();

    return {
      totalSales: parseFloat(totalSales?.total || "0"),
      totalPurchases: parseFloat(totalPurchases?.total || "0"),
      totalProducts,
      totalCustomers,
      last30DaysSales: parseFloat(recentSales?.total || "0"),
      last30DaysPurchases: parseFloat(recentPurchases?.total || "0"),
      estimatedProfit:
        parseFloat(recentSales?.total || "0") - parseFloat(recentPurchases?.total || "0"),
    };
  }

  async getProfitLoss(query: { from?: string; to?: string; warehouseId?: number }) {
    const { startDate, endDate } = this.parseDateRange(query.from, query.to);

    const sales = await this.saleRepo
      .createQueryBuilder("sale")
      .leftJoinAndSelect("sale.items", "items")
      .leftJoinAndSelect("items.inventoryItem", "product")
      .where("sale.createdAt BETWEEN :start AND :end", { start: startDate, end: endDate })
      .orderBy("sale.createdAt", "DESC")
      .getMany();

    const purchases = await this.purchaseRepo
      .createQueryBuilder("purchase")
      .leftJoinAndSelect("purchase.items", "items")
      .leftJoinAndSelect("items.inventoryItem", "product")
      .where("purchase.createdAt BETWEEN :start AND :end", { start: startDate, end: endDate })
      .orderBy("purchase.createdAt", "DESC")
      .getMany();

    const totalSales = sales.reduce((sum, s) => sum + parseFloat(String(s.totalAmount || 0)), 0);
    const totalCost = purchases.reduce((sum, p) => sum + parseFloat(String(p.totalAmount || 0)), 0);
    const grossProfit = totalSales - totalCost;
    const margin = totalSales > 0 ? ((grossProfit / totalSales) * 100).toFixed(1) : "0";

    // Group by month
    const monthlyData: Record<string, { sales: number; purchases: number; profit: number }> = {};
    sales.forEach((s) => {
      const month = new Date(s.createdAt).toISOString().slice(0, 7);
      if (!monthlyData[month]) monthlyData[month] = { sales: 0, purchases: 0, profit: 0 };
      monthlyData[month].sales += parseFloat(String(s.totalAmount || 0));
    });
    purchases.forEach((p) => {
      const month = new Date(p.createdAt).toISOString().slice(0, 7);
      if (!monthlyData[month]) monthlyData[month] = { sales: 0, purchases: 0, profit: 0 };
      monthlyData[month].purchases += parseFloat(String(p.totalAmount || 0));
    });
    Object.keys(monthlyData).forEach((m) => {
      monthlyData[m].profit = monthlyData[m].sales - monthlyData[m].purchases;
    });

    return {
      summary: { totalSales, totalCost, grossProfit, margin: parseFloat(margin) },
      monthly: Object.entries(monthlyData)
        .map(([month, data]) => ({ month, ...data }))
        .sort((a, b) => a.month.localeCompare(b.month)),
      recentSales: sales.slice(0, 10),
      recentPurchases: purchases.slice(0, 10),
    };
  }

  async getSalesReport(query: {
    from?: string; to?: string; warehouseId?: number; page: number; limit: number;
  }) {
    const { startDate, endDate } = this.parseDateRange(query.from, query.to);
    const skip = (query.page - 1) * query.limit;

    const qb = this.saleRepo
      .createQueryBuilder("sale")
      .leftJoinAndSelect("sale.customer", "customer")
      .leftJoinAndSelect("sale.items", "items")
      .leftJoinAndSelect("items.inventoryItem", "product")
      .where("sale.createdAt BETWEEN :start AND :end", { start: startDate, end: endDate })
      .orderBy("sale.createdAt", "DESC");

    const total = await qb.getCount();
    const data = await qb.skip(skip).take(query.limit).getMany();

    const totalAmount = data.reduce((sum, s) => sum + parseFloat(String(s.totalAmount || 0)), 0);
    const totalProfit = data.reduce((sum, s) => sum + parseFloat(String(s.profit || 0)), 0);

    return {
      data,
      total,
      page: query.page,
      totalPages: Math.ceil(total / query.limit),
      summary: { totalAmount, totalProfit, count: total },
    };
  }

  async getPurchasesReport(query: {
    from?: string; to?: string; warehouseId?: number; page: number; limit: number;
  }) {
    const { startDate, endDate } = this.parseDateRange(query.from, query.to);
    const skip = (query.page - 1) * query.limit;

    const qb = this.purchaseRepo
      .createQueryBuilder("purchase")
      .leftJoinAndSelect("purchase.items", "items")
      .leftJoinAndSelect("items.inventoryItem", "product")
      .where("purchase.createdAt BETWEEN :start AND :end", { start: startDate, end: endDate })
      .orderBy("purchase.createdAt", "DESC");

    const total = await qb.getCount();
    const data = await qb.skip(skip).take(query.limit).getMany();

    const totalAmount = data.reduce((sum, p) => sum + parseFloat(String(p.totalAmount || 0)), 0);

    return {
      data,
      total,
      page: query.page,
      totalPages: Math.ceil(total / query.limit),
      summary: { totalAmount, count: total },
    };
  }

  async getLedger(query: { from?: string; to?: string; page: number; limit: number }) {
    const { startDate, endDate } = this.parseDateRange(query.from, query.to);
    const skip = (query.page - 1) * query.limit;

    // Combine sales and purchases into a unified ledger
    const sales = await this.saleRepo
      .createQueryBuilder("sale")
      .leftJoinAndSelect("sale.customer", "customer")
      .where("sale.createdAt BETWEEN :start AND :end", { start: startDate, end: endDate })
      .getMany();

    const purchases = await this.purchaseRepo
      .createQueryBuilder("purchase")
      .where("purchase.createdAt BETWEEN :start AND :end", { start: startDate, end: endDate })
      .getMany();

    const entries = [
      ...sales.map((s) => ({
        id: `SALE-${s.id}`,
        date: s.createdAt,
        type: "SALE" as const,
        reference: s.invoiceNumber,
        description: `Sale to ${s.customer?.name || "Walk-in"}`,
        debit: parseFloat(String(s.totalAmount || 0)),
        credit: 0,
        balance: 0,
      })),
      ...purchases.map((p) => ({
        id: `PURCHASE-${p.id}`,
        date: p.createdAt,
        type: "PURCHASE" as const,
        reference: p.orderNumber,
        description: `Purchase order ${p.orderNumber}`,
        debit: 0,
        credit: parseFloat(String(p.totalAmount || 0)),
        balance: 0,
      })),
    ]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Calculate running balance
    let runningBalance = 0;
    entries.forEach((e) => {
      runningBalance += e.debit - e.credit;
      e.balance = runningBalance;
    });

    const total = entries.length;
    const data = entries.slice(skip, skip + query.limit);

    return { data, total, page: query.page, totalPages: Math.ceil(total / query.limit) };
  }

  async getCustomerLedger(query: {
    customerId?: number; from?: string; to?: string; page: number; limit: number;
  }) {
    const { startDate, endDate } = this.parseDateRange(query.from, query.to);
    const skip = (query.page - 1) * query.limit;

    const qb = this.saleRepo
      .createQueryBuilder("sale")
      .leftJoinAndSelect("sale.customer", "customer")
      .leftJoinAndSelect("sale.items", "items")
      .leftJoinAndSelect("items.inventoryItem", "product")
      .where("sale.createdAt BETWEEN :start AND :end", { start: startDate, end: endDate });

    if (query.customerId) {
      qb.andWhere("sale.customerId = :customerId", { customerId: query.customerId });
    }

    qb.orderBy("sale.createdAt", "DESC");

    const total = await qb.getCount();
    const data = await qb.skip(skip).take(query.limit).getMany();

    const totalSpent = data.reduce((sum, s) => sum + parseFloat(String(s.totalAmount || 0)), 0);

    // Customer summary
    const customers = await this.customerRepo
      .createQueryBuilder("customer")
      .select("customer.id")
      .addSelect("customer.name")
      .getMany();

    const customerSummaries = customers.map((c) => {
      const customerSales = data.filter((s) => s.customer?.id === c.id);
      return {
        customerId: c.id,
        customerName: c.name,
        totalPurchases: customerSales.length,
        totalSpent: customerSales.reduce(
          (sum, s) => sum + parseFloat(String(s.totalAmount || 0)), 0
        ),
      };
    }).filter((c) => c.totalPurchases > 0).sort((a, b) => b.totalSpent - a.totalSpent);

    return {
      data,
      total,
      page: query.page,
      totalPages: Math.ceil(total / query.limit),
      summary: { totalSpent, count: total },
      customerSummaries,
    };
  }

  async getItemLedger(query: {
    itemId?: number; from?: string; to?: string; page: number; limit: number;
  }) {
    const { startDate, endDate } = this.parseDateRange(query.from, query.to);
    const skip = (query.page - 1) * query.limit;

    // Get sale items in date range
    const saleItemsQb = this.saleItemRepo
      .createQueryBuilder("si")
      .leftJoinAndSelect("si.sale", "sale")
      .leftJoinAndSelect("si.inventoryItem", "product")
      .where("sale.createdAt BETWEEN :start AND :end", { start: startDate, end: endDate });

    const purchaseItemsQb = this.purchaseItemRepo
      .createQueryBuilder("pi")
      .leftJoinAndSelect("pi.purchase", "purchase")
      .leftJoinAndSelect("pi.inventoryItem", "product")
      .where("purchase.createdAt BETWEEN :start AND :end", { start: startDate, end: endDate });

    if (query.itemId) {
      saleItemsQb.andWhere("si.inventoryItemId = :itemId", { itemId: query.itemId });
      purchaseItemsQb.andWhere("pi.inventoryItemId = :itemId", { itemId: query.itemId });
    }

    const saleItems = await saleItemsQb.getMany();
    const purchaseItems = await purchaseItemsQb.getMany();

    const entries = [
      ...saleItems.map((si) => ({
        date: si.sale?.createdAt,
        type: "SALE" as const,
        productName: si.inventoryItem?.name || "Unknown",
        quantity: si.quantity,
        unitPrice: parseFloat(String(si.unitPrice || 0)),
        total: parseFloat(String(si.totalPrice || 0)),
      })),
      ...purchaseItems.map((pi) => ({
        date: pi.purchase?.createdAt,
        type: "PURCHASE" as const,
        productName: pi.inventoryItem?.name || "Unknown",
        quantity: pi.quantity,
        unitPrice: parseFloat(String(pi.unitPrice || 0)),
        total: parseFloat(String(pi.totalPrice || 0)),
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const total = entries.length;
    const data = entries.slice(skip, skip + query.limit);

    // Item summaries
    const allItems = [...new Set([...saleItems.map(s => s.inventoryItem), ...purchaseItems.map(p => p.inventoryItem)].filter(Boolean))];
    const itemSummaries = allItems.map((item) => {
      const sold = saleItems.filter((si) => si.inventoryItem?.id === item.id);
      const bought = purchaseItems.filter((pi) => pi.inventoryItem?.id === item.id);
      return {
        itemId: item.id,
        productName: item.name,
        totalSold: sold.reduce((sum, s) => sum + s.quantity, 0),
        totalPurchased: bought.reduce((sum, p) => sum + p.quantity, 0),
        totalRevenue: sold.reduce((sum, s) => sum + parseFloat(String(s.totalPrice || 0)), 0),
        totalCost: bought.reduce((sum, p) => sum + parseFloat(String(p.totalPrice || 0)), 0),
      };
    }).sort((a, b) => b.totalRevenue - a.totalRevenue);

    return {
      data,
      total,
      page: query.page,
      totalPages: Math.ceil(total / query.limit),
      itemSummaries,
    };
  }
}
