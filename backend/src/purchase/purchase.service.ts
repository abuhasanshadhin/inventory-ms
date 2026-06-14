import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import { Purchase } from "./purchase.entity";
import { PurchaseItem } from "./purchase-item.entity";
import { InventoryItem } from "../inventory/inventory.entity";
import { ItemVariation } from "../inventory/item-variation.entity";
import { InventoryBatchService } from "../inventory/inventory-batch.service";
import { VariationService } from "../inventory/variation.service";
import { CreatePurchaseDto, UpdatePurchaseStatusDto } from "./dto/purchase.dto";
import { EventsGateway } from "../websocket/events.gateway";

@Injectable()
export class PurchaseService {
  constructor(
    @InjectRepository(Purchase)
    private purchaseRepository: Repository<Purchase>,
    @InjectRepository(PurchaseItem)
    private purchaseItemRepository: Repository<PurchaseItem>,
    @InjectRepository(InventoryItem)
    private inventoryRepository: Repository<InventoryItem>,
    private batchService: InventoryBatchService,
    private variationService: VariationService,
    private dataSource: DataSource,
    private eventsGateway: EventsGateway,
  ) {}

  async findAll(query?: {
    userId?: number;
    page?: number;
    limit?: number;
  }): Promise<{
    data: Purchase[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query?.userId) {
      where.userId = query.userId;
    }

    const [data, total] = await this.purchaseRepository.findAndCount({
      where,
      relations: ["items", "items.inventoryItem", "user"],
      order: { createdAt: "DESC" },
      skip,
      take: limit,
    });

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<Purchase> {
    const purchase = await this.purchaseRepository.findOne({
      where: { id },
      relations: ["items", "items.inventoryItem", "user"],
    });
    if (!purchase) {
      throw new NotFoundException(`Purchase with ID ${id} not found`);
    }
    return purchase;
  }

  async create(
    createDto: CreatePurchaseDto,
    userId: number,
  ): Promise<Purchase> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Generate order number
      const orderCount = await this.purchaseRepository.count();
      const orderNumber = `ORD-${String(orderCount + 1).padStart(6, "0")}`;

      // Validate items and calculate total
      let totalAmount = 0;
      const purchaseItems: Partial<PurchaseItem>[] = [];

      for (const item of createDto.items) {
        const inventoryItem = await queryRunner.manager.findOne(InventoryItem, {
          where: { id: item.inventoryItemId },
        });

        if (!inventoryItem) {
          throw new BadRequestException(
            `Inventory item ${item.inventoryItemId} not found`,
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

        // Use custom price if provided, otherwise use variation cost or inventory price
        const purchasePrice =
          item.unitPrice !== undefined
            ? item.unitPrice
            : variation
              ? Number(variation.costPrice) || Number(inventoryItem.price)
              : Number(inventoryItem.price);
        const totalPrice = purchasePrice * item.quantity;
        totalAmount += totalPrice;

        purchaseItems.push({
          inventoryItemId: item.inventoryItemId,
          variationId: item.variationId || undefined,
          quantity: item.quantity,
          unitPrice: purchasePrice,
          totalPrice,
        });

        // Create a new batch for this purchase (FIFO tracking)
        await this.batchService.addBatch(
          item.inventoryItemId,
          item.quantity,
          purchasePrice,
          undefined,
          undefined,
          item.variationId,
        );

        // Update stock: variation or parent item
        if (item.variationId && variation) {
          const newVariationQty = variation.quantity + item.quantity;
          await queryRunner.manager.update(ItemVariation, item.variationId, {
            quantity: newVariationQty,
            costPrice: purchasePrice,
          });

          // Update parent item's last purchase price and recalculate total quantity
          inventoryItem.lastPurchasePrice = purchasePrice;
          const allVariations = await queryRunner.manager.find(ItemVariation, {
            where: { inventoryItemId: item.inventoryItemId },
          });
          inventoryItem.quantity = allVariations.reduce(
            (sum, v) => sum + v.quantity,
            0,
          );
        } else {
          inventoryItem.quantity += item.quantity;
          inventoryItem.lastPurchasePrice = purchasePrice;
        }

        // Update cost price based on batches
        const batchSummary = await this.batchService.getBatchSummary(
          item.inventoryItemId,
        );
        inventoryItem.costPrice =
          batchSummary.totalQuantity > 0
            ? batchSummary.totalValue / batchSummary.totalQuantity
            : 0;

        await queryRunner.manager.save(inventoryItem);
      }

      // Create purchase
      const purchase = this.purchaseRepository.create({
        orderNumber,
        userId,
        totalAmount,
        notes: createDto.notes,
        shippingAddress: createDto.shippingAddress,
        paymentMethod: createDto.paymentMethod,
        status: "confirmed",
      });

      const savedPurchase = await queryRunner.manager.save(purchase);

      // Create purchase items
      for (const item of purchaseItems) {
        const purchaseItem = this.purchaseItemRepository.create({
          ...item,
          purchaseId: savedPurchase.id,
        });
        await queryRunner.manager.save(purchaseItem);
      }

      await queryRunner.commitTransaction();

      const result = await this.findOne(savedPurchase.id);
      this.eventsGateway.broadcastAll("purchase:created", result);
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
    updateDto: UpdatePurchaseStatusDto,
  ): Promise<Purchase> {
    const purchase = await this.findOne(id);
    purchase.status = updateDto.status;
    await this.purchaseRepository.save(purchase);
    return purchase;
  }

  async getStats(): Promise<{
    totalPurchases: number;
    totalSpent: number;
    pendingOrders: number;
  }> {
    const totalPurchases = await this.purchaseRepository.count();
    const result = await this.purchaseRepository
      .createQueryBuilder("purchase")
      .select("SUM(purchase.totalAmount)", "totalSpent")
      .getRawOne();
    const pendingOrders = await this.purchaseRepository.count({
      where: { status: "pending" },
    });

    return {
      totalPurchases,
      totalSpent: parseFloat(result?.totalSpent) || 0,
      pendingOrders,
    };
  }
}
