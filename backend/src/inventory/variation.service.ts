import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ItemVariation } from './item-variation.entity';
import { InventoryItem } from './inventory.entity';
import { CreateVariationDto, UpdateVariationDto } from './dto/variation.dto';

@Injectable()
export class VariationService {
  constructor(
    @InjectRepository(ItemVariation)
    private variationRepository: Repository<ItemVariation>,
    @InjectRepository(InventoryItem)
    private itemRepository: Repository<InventoryItem>,
  ) {}

  async findByItem(inventoryItemId: number): Promise<ItemVariation[]> {
    return this.variationRepository.find({
      where: { inventoryItemId },
      order: { name: 'ASC' },
    });
  }

  async findOne(id: number): Promise<ItemVariation> {
    const variation = await this.variationRepository.findOne({
      where: { id },
      relations: ['inventoryItem'],
    });
    if (!variation) {
      throw new NotFoundException(`Variation with ID ${id} not found`);
    }
    return variation;
  }

  async create(inventoryItemId: number, createDto: CreateVariationDto): Promise<ItemVariation> {
    const item = await this.itemRepository.findOne({ where: { id: inventoryItemId } });
    if (!item) {
      throw new NotFoundException(`Item ${inventoryItemId} not found`);
    }

    // Mark parent as having variations
    if (!item.hasVariations) {
      item.hasVariations = true;
      await this.itemRepository.save(item);
    }

    const variation = this.variationRepository.create({
      ...createDto,
      inventoryItemId,
    });
    return this.variationRepository.save(variation);
  }

  async update(id: number, updateDto: UpdateVariationDto): Promise<ItemVariation> {
    const variation = await this.findOne(id);
    Object.assign(variation, updateDto);
    return this.variationRepository.save(variation);
  }

  async remove(id: number): Promise<void> {
    const variation = await this.findOne(id);
    await this.variationRepository.remove(variation);

    // Check if parent still has variations
    const remaining = await this.variationRepository.count({
      where: { inventoryItemId: variation.inventoryItemId },
    });
    if (remaining === 0) {
      await this.itemRepository.update(variation.inventoryItemId, { hasVariations: false });
    }
  }

  async updateStock(id: number, quantityChange: number): Promise<ItemVariation> {
    const variation = await this.findOne(id);
    variation.quantity += quantityChange;
    if (variation.quantity < 0) {
      variation.quantity = 0;
    }
    return this.variationRepository.save(variation);
  }
}
