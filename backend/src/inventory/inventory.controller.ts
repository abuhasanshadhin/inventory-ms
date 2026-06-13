import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Request,
  ForbiddenException,
} from "@nestjs/common";
import { InventoryService } from "./inventory.service";
import { InventoryBatchService } from "./inventory-batch.service";
import { VariationService } from "./variation.service";
import {
  CreateInventoryItemDto,
  UpdateInventoryItemDto,
} from "./dto/inventory.dto";
import { CreateVariationDto, UpdateVariationDto } from "./dto/variation.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard, Roles, RequireFeature } from "../auth/roles.guard";
import { OrganizationService } from "../organization/organization.service";

@Controller("api/inventory")
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(
    private readonly inventoryService: InventoryService,
    private readonly batchService: InventoryBatchService,
    private readonly variationService: VariationService,
    private readonly orgService: OrganizationService,
  ) {}

  @Get()
  async findAll(
    @Query("search") search?: string,
    @Query("categoryId") categoryId?: string,
    @Query("subcategoryId") subcategoryId?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    const result = await this.inventoryService.findAll({
      search,
      categoryId: categoryId ? parseInt(categoryId) : undefined,
      subcategoryId: subcategoryId ? parseInt(subcategoryId) : undefined,
      status,
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });

    // Enrich each item with batch cost info
    const enrichedItems = await Promise.all(
      result.data.map(async (item) => {
        const batchSummary = await this.batchService.getBatchSummary(item.id);
        return {
          ...item,
          batchInfo: {
            batchCount: batchSummary.batches.length,
            oldestCost: batchSummary.oldestCost,
            newestCost: batchSummary.newestCost,
            totalBatchQty: batchSummary.totalQuantity,
            totalBatchValue: batchSummary.totalValue,
          },
        };
      }),
    );

    return { ...result, data: enrichedItems };
  }

  @Get("stats")
  getStats() {
    return this.inventoryService.getStats();
  }

  @Get("low-stock")
  getLowStockItems() {
    return this.inventoryService.getLowStockItems();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.inventoryService.findOne(id);
  }

  @Get(":id/batches")
  getBatches(@Param("id", ParseIntPipe) id: number) {
    return this.batchService.getBatchSummary(id);
  }

  @Post()
  async create(@Body() createDto: CreateInventoryItemDto, @Request() req) {
    // Check product limit for the organization
    if (req.user.organizationId && !req.user.isSuperAdmin) {
      const org = await this.orgService.findOne(req.user.organizationId);
      const productCount = await this.inventoryService.count();
      if (productCount >= org.maxProducts) {
        throw new ForbiddenException(
          `Product limit reached (${org.maxProducts}). Upgrade your plan to add more products.`,
        );
      }
    }
    return this.inventoryService.create(createDto);
  }

  @Put(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateDto: UpdateInventoryItemDto,
  ) {
    return this.inventoryService.update(id, updateDto);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.inventoryService.remove(id);
  }

  // Variation endpoints
  @Get(":id/variations")
  getVariations(@Param("id", ParseIntPipe) id: number) {
    return this.variationService.findByItem(id);
  }

  @Post(":id/variations")
  createVariation(
    @Param("id", ParseIntPipe) id: number,
    @Body() createDto: CreateVariationDto,
  ) {
    return this.variationService.create(id, createDto);
  }

  @Put("variations/:variationId")
  updateVariation(
    @Param("variationId", ParseIntPipe) variationId: number,
    @Body() updateDto: UpdateVariationDto,
  ) {
    return this.variationService.update(variationId, updateDto);
  }

  @Delete("variations/:variationId")
  removeVariation(@Param("variationId", ParseIntPipe) variationId: number) {
    return this.variationService.remove(variationId);
  }
}
