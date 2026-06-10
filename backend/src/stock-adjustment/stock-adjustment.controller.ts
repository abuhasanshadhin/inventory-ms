import { Controller, Get, Post, Body, ParseIntPipe, UseGuards, Request } from '@nestjs/common';
import { StockAdjustmentService } from './stock-adjustment.service';
import { CreateStockAdjustmentDto } from './dto/stock-adjustment.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('api/stock-adjustments')
@UseGuards(JwtAuthGuard)
export class StockAdjustmentController {
  constructor(private readonly adjustmentService: StockAdjustmentService) {}

  @Get()
  findAll() {
    return this.adjustmentService.findAll();
  }

  @Get('reasons')
  getReasons() {
    return this.adjustmentService.getReasons();
  }

  @Post()
  create(@Body() createDto: CreateStockAdjustmentDto, @Request() req) {
    return this.adjustmentService.create(createDto, req.user.sub);
  }
}
