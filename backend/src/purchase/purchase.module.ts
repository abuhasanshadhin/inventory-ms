import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Purchase } from './purchase.entity';
import { PurchaseItem } from './purchase-item.entity';
import { InventoryItem } from '../inventory/inventory.entity';
import { InventoryBatch } from '../inventory/inventory-batch.entity';
import { ItemVariation } from '../inventory/item-variation.entity';
import { PurchaseService } from './purchase.service';
import { PurchaseController } from './purchase.controller';
import { InventoryBatchService } from '../inventory/inventory-batch.service';
import { VariationService } from '../inventory/variation.service';

@Module({
  imports: [TypeOrmModule.forFeature([Purchase, PurchaseItem, InventoryItem, InventoryBatch, ItemVariation])],
  controllers: [PurchaseController],
  providers: [PurchaseService, InventoryBatchService, VariationService],
  exports: [PurchaseService],
})
export class PurchaseModule {}
