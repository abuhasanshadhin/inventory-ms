import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { InventoryItem } from "./inventory.entity";
import {
  CreateInventoryItemDto,
  UpdateInventoryItemDto,
} from "./dto/inventory.dto";
import { EventsGateway } from "../websocket/events.gateway";

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(InventoryItem)
    private inventoryRepository: Repository<InventoryItem>,
    private eventsGateway: EventsGateway,
  ) {}

  async findAll(query?: {
    search?: string;
    categoryId?: number;
    subcategoryId?: number;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: InventoryItem[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.inventoryRepository
      .createQueryBuilder("item")
      .leftJoinAndSelect("item.category", "category")
      .leftJoinAndSelect("item.subcategory", "subcategory")
      .leftJoinAndSelect("item.supplier", "supplier")
      .leftJoinAndSelect("item.variations", "variations");

    if (query?.search) {
      qb.where("item.name LIKE :search OR item.sku LIKE :search", {
        search: `%${query.search}%`,
      });
    }

    if (query?.categoryId) {
      qb.andWhere("item.categoryId = :categoryId", {
        categoryId: query.categoryId,
      });
    }

    if (query?.subcategoryId) {
      qb.andWhere("item.subcategoryId = :subcategoryId", {
        subcategoryId: query.subcategoryId,
      });
    }

    if (query?.status) {
      qb.andWhere("item.status = :status", { status: query.status });
    }

    const total = await qb.getCount();
    const data = await qb.skip(skip).take(limit).getMany();

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<InventoryItem> {
    const item = await this.inventoryRepository.findOne({
      where: { id },
      relations: ["category", "subcategory", "supplier", "variations"],
    });
    if (!item) {
      throw new NotFoundException(`Inventory item with ID ${id} not found`);
    }
    return item;
  }

  async create(createDto: CreateInventoryItemDto): Promise<InventoryItem> {
    const item = this.inventoryRepository.create(createDto);
    const saved = await this.inventoryRepository.save(item);
    this.eventsGateway.broadcastAll("inventory:created", saved);
    return saved;
  }

  async update(
    id: number,
    updateDto: UpdateInventoryItemDto,
  ): Promise<InventoryItem> {
    const item = await this.findOne(id);
    Object.assign(item, updateDto);
    const saved = await this.inventoryRepository.save(item);
    this.eventsGateway.broadcastAll("inventory:updated", saved);
    return saved;
  }

  async remove(id: number): Promise<void> {
    const item = await this.findOne(id);
    await this.inventoryRepository.remove(item);
    this.eventsGateway.broadcastAll("inventory:deleted", { id });
  }

  async getLowStockItems(): Promise<InventoryItem[]> {
    return this.inventoryRepository
      .createQueryBuilder("item")
      .leftJoinAndSelect("item.category", "category")
      .leftJoinAndSelect("item.supplier", "supplier")
      .leftJoinAndSelect("item.variations", "variations")
      .where("item.quantity <= item.reorderLevel")
      .getMany();
  }

  async getStats(): Promise<{
    totalItems: number;
    totalValue: number;
    lowStockCount: number;
  }> {
    const totalItems = await this.inventoryRepository.count();
    const result = await this.inventoryRepository
      .createQueryBuilder("item")
      .select("SUM(item.price * item.quantity)", "totalValue")
      .getRawOne();
    const lowStockItems = await this.getLowStockItems();

    return {
      totalItems,
      totalValue: parseFloat(result?.totalValue) || 0,
      lowStockCount: lowStockItems.length,
    };
  }

  async count(): Promise<number> {
    return this.inventoryRepository.count();
  }
}
