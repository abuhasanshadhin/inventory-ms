import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InventoryBatch } from './inventory-batch.entity';

export interface FifoResult {
  batchId: number;
  quantity: number;
  costPrice: number;
}

@Injectable()
export class InventoryBatchService {
  constructor(
    @InjectRepository(InventoryBatch)
    private batchRepository: Repository<InventoryBatch>,
  ) {}

  // Add a new batch when purchasing
  async addBatch(
    inventoryItemId: number,
    quantity: number,
    costPrice: number,
    purchaseId?: number,
    purchaseOrderNumber?: string,
    variationId?: number,
  ): Promise<InventoryBatch> {
    const batch = this.batchRepository.create({
      inventoryItemId,
      variationId: variationId || undefined,
      originalQuantity: quantity,
      remainingQuantity: quantity,
      costPrice,
      purchaseId,
      purchaseOrderNumber,
    });
    return this.batchRepository.save(batch);
  }

  // Get all batches for an item (oldest first for FIFO)
  // If variationId is provided, only get batches for that variation
  async getBatches(inventoryItemId: number, variationId?: number): Promise<InventoryBatch[]> {
    const where: any = { inventoryItemId };
    if (variationId) {
      where.variationId = variationId;
    }
    return this.batchRepository.find({
      where,
      order: { createdAt: 'ASC' }, // FIFO: oldest first
    });
  }

  // Get available quantity across all batches
  async getAvailableQuantity(inventoryItemId: number, variationId?: number): Promise<number> {
    const batches = await this.getBatches(inventoryItemId, variationId);
    return batches.reduce((sum, batch) => sum + batch.remainingQuantity, 0);
  }

  // Calculate FIFO cost for selling quantity
  // Returns array of batches to consume and total cost
  async calculateFifoCost(
    inventoryItemId: number,
    sellQuantity: number,
    variationId?: number,
  ): Promise<{ results: FifoResult[]; totalCost: number; averageCost: number }> {
    const batches = await this.getBatches(inventoryItemId, variationId);
    const results: FifoResult[] = [];
    let remaining = sellQuantity;
    let totalCost = 0;

    for (const batch of batches) {
      if (remaining <= 0) break;
      if (batch.remainingQuantity <= 0) continue;

      const qtyFromBatch = Math.min(remaining, batch.remainingQuantity);
      results.push({
        batchId: batch.id,
        quantity: qtyFromBatch,
        costPrice: Number(batch.costPrice),
      });
      totalCost += qtyFromBatch * Number(batch.costPrice);
      remaining -= qtyFromBatch;
    }

    if (remaining > 0) {
      throw new Error(`Insufficient batch stock. Missing ${remaining} units`);
    }

    return {
      results,
      totalCost,
      averageCost: totalCost / sellQuantity,
    };
  }

  // Consume batches after sale (reduce remaining quantity)
  async consumeBatches(fifoResults: FifoResult[]): Promise<void> {
    for (const result of fifoResults) {
      await this.batchRepository
        .createQueryBuilder()
        .update(InventoryBatch)
        .set({ remainingQuantity: () => `remainingQuantity - ${result.quantity}` })
        .where('id = :id', { id: result.batchId })
        .execute();
    }
  }

  // Return batches (for refunds)
  async returnBatches(fifoResults: FifoResult[]): Promise<void> {
    for (const result of fifoResults) {
      await this.batchRepository
        .createQueryBuilder()
        .update(InventoryBatch)
        .set({ remainingQuantity: () => `remainingQuantity + ${result.quantity}` })
        .where('id = :id', { id: result.batchId })
        .execute();
    }
  }

  // Get batch summary for an item (or a specific variation)
  async getBatchSummary(inventoryItemId: number, variationId?: number): Promise<{
    totalQuantity: number;
    totalValue: number;
    oldestCost: number;
    newestCost: number;
    batches: InventoryBatch[];
  }> {
    const batches = await this.getBatches(inventoryItemId, variationId);
    const activeBatches = batches.filter(b => b.remainingQuantity > 0);
    
    const totalQuantity = activeBatches.reduce((sum, b) => sum + b.remainingQuantity, 0);
    const totalValue = activeBatches.reduce((sum, b) => sum + (b.remainingQuantity * Number(b.costPrice)), 0);

    return {
      totalQuantity,
      totalValue,
      oldestCost: activeBatches.length > 0 ? Number(activeBatches[0].costPrice) : 0,
      newestCost: activeBatches.length > 0 ? Number(activeBatches[activeBatches.length - 1].costPrice) : 0,
      batches: activeBatches,
    };
  }
}
