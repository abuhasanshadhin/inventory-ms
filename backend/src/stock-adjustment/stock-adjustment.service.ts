import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StockAdjustment } from './stock-adjustment.entity';
import { InventoryItem } from '../inventory/inventory.entity';
import { CreateStockAdjustmentDto } from './dto/stock-adjustment.dto';

@Injectable()
export class StockAdjustmentService {
  constructor(
    @InjectRepository(StockAdjustment)
    private adjustmentRepository: Repository<StockAdjustment>,
    @InjectRepository(InventoryItem)
    private inventoryRepository: Repository<InventoryItem>,
  ) {}

  async findAll(): Promise<StockAdjustment[]> {
    return this.adjustmentRepository.find({
      relations: ['inventoryItem', 'user'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<StockAdjustment> {
    const adjustment = await this.adjustmentRepository.findOne({
      where: { id },
      relations: ['inventoryItem', 'user'],
    });
    if (!adjustment) {
      throw new NotFoundException(`Adjustment with ID ${id} not found`);
    }
    return adjustment;
  }

  async create(createDto: CreateStockAdjustmentDto, userId: number): Promise<StockAdjustment> {
    const item = await this.inventoryRepository.findOne({
      where: { id: createDto.inventoryItemId },
    });

    if (!item) {
      throw new NotFoundException(`Inventory item ${createDto.inventoryItemId} not found`);
    }

    const previousQuantity = item.quantity;
    const newQuantity = previousQuantity + createDto.quantityChange;

    if (newQuantity < 0) {
      throw new BadRequestException(
        `Cannot reduce stock below 0. Current: ${previousQuantity}, Adjustment: ${createDto.quantityChange}`
      );
    }

    // Generate adjustment number
    const count = await this.adjustmentRepository.count();
    const adjustmentNumber = `ADJ-${String(count + 1).padStart(6, '0')}`;

    // Update inventory quantity
    item.quantity = newQuantity;
    await this.inventoryRepository.save(item);

    // Create adjustment record
    const adjustment = this.adjustmentRepository.create({
      adjustmentNumber,
      inventoryItemId: createDto.inventoryItemId,
      quantityChange: createDto.quantityChange,
      previousQuantity,
      newQuantity,
      reason: createDto.reason,
      notes: createDto.notes,
      userId,
    });

    return this.adjustmentRepository.save(adjustment);
  }

  async getReasons(): Promise<string[]> {
    return ['damaged', 'expired', 'theft', 'audit_correction', 'return', 'sample', 'other'];
  }
}
