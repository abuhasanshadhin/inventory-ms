import { IsString, IsNumber, IsOptional, IsBoolean, Min } from 'class-validator';

export class CreateVariationDto {
  @IsString()
  name: string;

  @IsString()
  sku: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  price?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  costPrice?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  quantity?: number;
}

export class UpdateVariationDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  sku?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  price?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  costPrice?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  quantity?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}
