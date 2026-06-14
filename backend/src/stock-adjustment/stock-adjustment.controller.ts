import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Request,
} from "@nestjs/common";
import { StockAdjustmentService } from "./stock-adjustment.service";
import { CreateStockAdjustmentDto } from "./dto/stock-adjustment.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";

@Controller("api/stock-adjustments")
@UseGuards(JwtAuthGuard, RolesGuard)
export class StockAdjustmentController {
  constructor(private readonly adjustmentService: StockAdjustmentService) {}

  @Get()
  findAll(@Query("page") page?: string, @Query("limit") limit?: string) {
    return this.adjustmentService.findAll({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  @Get("reasons")
  getReasons() {
    return this.adjustmentService.getReasons();
  }

  @Post()
  create(@Body() createDto: CreateStockAdjustmentDto, @Request() req) {
    return this.adjustmentService.create(createDto, req.user.sub);
  }
}
