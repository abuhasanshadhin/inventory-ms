import { IsNumber, IsString, IsOptional, Min } from 'class-validator';

export class CreateStockAdjustmentDto {
  @IsNumber()
  inventoryItemId: number;

  @IsNumber()
  quantityChange: number; // positive or negative

  @IsString()
  reason: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
