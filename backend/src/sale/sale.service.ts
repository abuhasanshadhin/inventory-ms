import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { Sale } from "./sale.entity";
import { SaleItem } from "./sale-item.entity";
import { InventoryItem } from "../inventory/inventory.entity";
import { ItemVariation } from "../inventory/item-variation.entity";
import {
  InventoryBatchService,
  FifoResult,
} from "../inventory/inventory-batch.service";
import { VariationService } from "../inventory/variation.service";
import { CustomerService } from "../customer/customer.service";
import { CreateSaleDto, UpdateSaleStatusDto } from "./dto/sale.dto";
import { EventsGateway } from "../websocket/events.gateway";

@Injectable()
export class SaleService {
  constructor(
    @InjectRepository(Sale)
    private saleRepository: Repository<Sale>,
    @InjectRepository(SaleItem)
    private saleItemRepository: Repository<SaleItem>,
    @InjectRepository(InventoryItem)
    private inventoryRepository: Repository<InventoryItem>,
    private batchService: InventoryBatchService,
    private variationService: VariationService,
    private customerService: CustomerService,
    private dataSource: DataSource,
    private eventsGateway: EventsGateway,
  ) {}

  async findAll(query?: {
    page?: number;
    limit?: number;
  }): Promise<{
    data: Sale[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const [data, total] = await this.saleRepository.findAndCount({
      relations: ["items", "items.inventoryItem", "user"],
      order: { createdAt: "DESC" },
      skip,
      take: limit,
    });

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<Sale> {
    const sale = await this.saleRepository.findOne({
      where: { id },
      relations: ["items", "items.inventoryItem", "user"],
    });
    if (!sale) {
      throw new NotFoundException(`Sale with ID ${id} not found`);
    }
    return sale;
  }

  async create(createDto: CreateSaleDto, userId: number): Promise<Sale> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Generate invoice number
      const saleCount = await this.saleRepository.count();
      const invoiceNumber = `INV-${String(saleCount + 1).padStart(6, "0")}`;

      // Find or create customer
      const customer = await this.customerService.findOrCreate({
        name: createDto.customerName,
        phone: createDto.customerPhone,
        email: createDto.customerEmail,
      });

      // Validate items and calculate totals
      let subtotal = 0;
      let totalCost = 0;
      const saleItems: Partial<SaleItem>[] = [];
      const allFifoResults: Map<number, FifoResult[]> = new Map();

      for (const item of createDto.items) {
        const inventoryItem = await queryRunner.manager.findOne(InventoryItem, {
          where: { id: item.inventoryItemId },
        });

        if (!inventoryItem) {
          throw new BadRequestException(
            `Product ${item.inventoryItemId} not found`,
          );
        }

        // If variation specified, verify it exists (use queryRunner for transaction consistency)
        let variation: ItemVariation | null = null;
        if (item.variationId) {
          variation = await queryRunner.manager.findOne(ItemVariation, {
            where: { id: item.variationId },
          });
          if (!variation) {
            throw new BadRequestException(
              `Variation ${item.variationId} not found`,
            );
          }
          if (variation.inventoryItemId !== item.inventoryItemId) {
            throw new BadRequestException(
              `Variation ${item.variationId} does not belong to item ${item.inventoryItemId}`,
            );
          }
        }

        // Check stock: variation quantity or parent item quantity
        const availableQty = variation
          ? variation.quantity
          : inventoryItem.quantity;
        if (availableQty < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for "${variation ? variation.name + " (" + inventoryItem.name + ")" : inventoryItem.name}". Available: ${availableQty}, Requested: ${item.quantity}`,
          );
        }

        // Use custom price if provided, otherwise use variation price or inventory selling price
        const sellingPrice =
          item.unitPrice !== undefined
            ? item.unitPrice
            : variation && variation.price
              ? Number(variation.price)
              : Number(inventoryItem.price);
        const totalPrice = sellingPrice * item.quantity;
        subtotal += totalPrice;

        // Calculate FIFO cost - use variation-specific batches if variation
        let itemCost = 0;
        let fifoResults: FifoResult[] = [];
        const batchSummary = await this.batchService.getBatchSummary(
          item.inventoryItemId,
          item.variationId,
        );

        if (batchSummary.totalQuantity > 0) {
          // Use FIFO batches
          const fifoResult = await this.batchService.calculateFifoCost(
            item.inventoryItemId,
            item.quantity,
            item.variationId,
          );
          itemCost = fifoResult.totalCost;
          fifoResults = fifoResult.results;
          allFifoResults.set(item.inventoryItemId, fifoResult.results);
          await this.batchService.consumeBatches(fifoResult.results);
        } else {
          // No batches exist - use cost price
          const costPrice = variation
            ? Number(variation.costPrice) || 0
            : Number(inventoryItem.costPrice) || 0;
          itemCost = costPrice * item.quantity;
        }

        totalCost += itemCost;
        const avgCost = item.quantity > 0 ? itemCost / item.quantity : 0;

        saleItems.push({
          inventoryItemId: item.inventoryItemId,
          variationId: item.variationId || undefined,
          quantity: item.quantity,
          unitPrice: sellingPrice,
          costPrice: avgCost,
          totalPrice,
          profit: totalPrice - itemCost,
        });

        // Decrease stock: variation or parent item
        if (item.variationId && variation) {
          const newVariationQty = Math.max(
            0,
            variation.quantity - item.quantity,
          );
          await queryRunner.manager.update(ItemVariation, item.variationId, {
            quantity: newVariationQty,
          });

          // Sync parent item quantity
          const allVariations = await queryRunner.manager.find(ItemVariation, {
            where: { inventoryItemId: item.inventoryItemId },
          });
          inventoryItem.quantity = allVariations.reduce(
            (sum, v) => sum + v.quantity,
            0,
          );
        } else {
          inventoryItem.quantity -= item.quantity;
        }

        // Update cost price based on remaining batches
        if (fifoResults.length > 0) {
          const remainingBatches = await this.batchService.getBatchSummary(
            item.inventoryItemId,
          );
          inventoryItem.costPrice =
            remainingBatches.totalQuantity > 0
              ? remainingBatches.totalValue / remainingBatches.totalQuantity
              : 0;
        }

        await queryRunner.manager.save(inventoryItem);
      }

      const discount = createDto.discount || 0;
      const tax = createDto.tax || 0;
      const totalAmount = subtotal - discount + tax;
      const profit = subtotal - totalCost - discount;
      const amountPaid = createDto.amountPaid || totalAmount;
      const changeAmount = Math.max(0, amountPaid - totalAmount);

      // Create sale
      const sale = this.saleRepository.create({
        invoiceNumber,
        userId,
        customerId: customer.id,
        subtotal,
        discount,
        tax,
        totalAmount,
        totalCost,
        profit,
        amountPaid,
        changeAmount,
        paymentMethod: createDto.paymentMethod || "cash",
        notes: createDto.notes,
        status: "completed",
      });

      const savedSale = await queryRunner.manager.save(sale);

      // Update customer purchase stats
      await this.customerService.updatePurchaseStats(customer.id, totalAmount);

      // Create sale items
      for (const item of saleItems) {
        const saleItem = this.saleItemRepository.create({
          ...item,
          saleId: savedSale.id,
        });
        await queryRunner.manager.save(saleItem);
      }

      await queryRunner.commitTransaction();

      const result = await this.findOne(savedSale.id);
      this.eventsGateway.broadcastAll("sale:created", result);
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async updateStatus(
    id: number,
    updateDto: UpdateSaleStatusDto,
  ): Promise<Sale> {
    const sale = await this.findOne(id);

    // If refunding, add items back to stock
    if (updateDto.status === "refunded" && sale.status !== "refunded") {
      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();
      await queryRunner.startTransaction();
      try {
        for (const item of sale.items) {
          const inventoryItem = await queryRunner.manager.findOne(
            InventoryItem,
            {
              where: { id: item.inventoryItemId },
            },
          );
          if (inventoryItem) {
            // Restore variation quantity if applicable
            if (item.variationId) {
              const variation = await queryRunner.manager.findOne(
                ItemVariation,
                {
                  where: { id: item.variationId },
                },
              );
              if (variation) {
                variation.quantity += item.quantity;
                await queryRunner.manager.update(
                  ItemVariation,
                  item.variationId,
                  {
                    quantity: variation.quantity,
                  },
                );
              }
              // Sync parent quantity
              const allVariations = await queryRunner.manager.find(
                ItemVariation,
                {
                  where: { inventoryItemId: item.inventoryItemId },
                },
              );
              inventoryItem.quantity = allVariations.reduce(
                (sum, v) => sum + v.quantity,
                0,
              );
            } else {
              inventoryItem.quantity += item.quantity;
            }
            await queryRunner.manager.save(inventoryItem);
          }
        }
        sale.status = updateDto.status;
        await queryRunner.manager.save(sale);
        await queryRunner.commitTransaction();
      } catch (error) {
        await queryRunner.rollbackTransaction();
        throw error;
      } finally {
        await queryRunner.release();
      }
    } else {
      sale.status = updateDto.status;
      await this.saleRepository.save(sale);
    }

    return sale;
  }

  async getStats(): Promise<{
    totalSales: number;
    totalRevenue: number;
    totalProfit: number;
    todaySales: number;
    todayRevenue: number;
    todayProfit: number;
  }> {
    const totalSales = await this.saleRepository.count();
    const totalResult = await this.saleRepository
      .createQueryBuilder("sale")
      .select("SUM(sale.totalAmount)", "total")
      .addSelect("SUM(sale.profit)", "profit")
      .where("sale.status != :status", { status: "refunded" })
      .getRawOne();

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todaySales = await this.saleRepository
      .createQueryBuilder("sale")
      .where("sale.createdAt >= :today", { today })
      .getCount();
    const todayResult = await this.saleRepository
      .createQueryBuilder("sale")
      .select("SUM(sale.totalAmount)", "total")
      .addSelect("SUM(sale.profit)", "profit")
      .where("sale.createdAt >= :today", { today })
      .andWhere("sale.status != :status", { status: "refunded" })
      .getRawOne();

    return {
      totalSales,
      totalRevenue: parseFloat(totalResult?.total) || 0,
      totalProfit: parseFloat(totalResult?.profit) || 0,
      todaySales,
      todayRevenue: parseFloat(todayResult?.total) || 0,
      todayProfit: parseFloat(todayResult?.profit) || 0,
    };
  }
}
