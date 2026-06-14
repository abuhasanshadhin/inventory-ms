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
import { PurchaseService } from "./purchase.service";
import { CreatePurchaseDto, UpdatePurchaseStatusDto } from "./dto/purchase.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard, RequireFeature } from "../auth/roles.guard";

@Controller("api/purchases")
@UseGuards(JwtAuthGuard, RolesGuard)
@RequireFeature("hasPurchaseModule")
export class PurchaseController {
  constructor(private readonly purchaseService: PurchaseService) {}

  @Get()
  findAll(
    @Request() req,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.purchaseService.findAll({
      userId: req.user.sub,
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  @Get("stats")
  getStats() {
    return this.purchaseService.getStats();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.purchaseService.findOne(id);
  }

  @Post()
  create(@Body() createDto: CreatePurchaseDto, @Request() req) {
    return this.purchaseService.create(createDto, req.user.sub);
  }

  @Put(":id/status")
  updateStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateDto: UpdatePurchaseStatusDto,
  ) {
    return this.purchaseService.updateStatus(id, updateDto);
  }
}
