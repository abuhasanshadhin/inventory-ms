import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Request,
} from "@nestjs/common";
import { SaleService } from "./sale.service";
import { CreateSaleDto, UpdateSaleStatusDto } from "./dto/sale.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard, RequireFeature } from "../auth/roles.guard";

@Controller("api/sales")
@UseGuards(JwtAuthGuard, RolesGuard)
@RequireFeature("hasSaleModule")
export class SaleController {
  constructor(private readonly saleService: SaleService) {}

  @Get()
  findAll(@Query("page") page?: string, @Query("limit") limit?: string) {
    return this.saleService.findAll({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  @Get("stats")
  getStats() {
    return this.saleService.getStats();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.saleService.findOne(id);
  }

  @Post()
  create(@Body() createDto: CreateSaleDto, @Request() req) {
    return this.saleService.create(createDto, req.user.sub);
  }

  @Put(":id/status")
  updateStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateDto: UpdateSaleStatusDto,
  ) {
    return this.saleService.updateStatus(id, updateDto);
  }
}
