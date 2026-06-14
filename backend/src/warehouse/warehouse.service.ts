import { Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Warehouse } from "./warehouse.entity";
import { CreateWarehouseDto, UpdateWarehouseDto } from "./dto/warehouse.dto";

@Injectable()
export class WarehouseService {
  constructor(
    @InjectRepository(Warehouse)
    private warehouseRepository: Repository<Warehouse>
  ) {}

  async findAll(query?: {
    search?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: Warehouse[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.warehouseRepository.createQueryBuilder("warehouse");

    if (query?.search) {
      qb.where("warehouse.name LIKE :search OR warehouse.code LIKE :search", {
        search: `%${query.search}%`,
      });
    }

    if (query?.isActive !== undefined) {
      qb.andWhere("warehouse.isActive = :isActive", {
        isActive: query.isActive,
      });
    }

    qb.orderBy("warehouse.name", "ASC");

    const total = await qb.getCount();
    const data = await qb.skip(skip).take(limit).getMany();

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findAllActive(): Promise<Warehouse[]> {
    return this.warehouseRepository.find({
      where: { isActive: true },
      order: { name: "ASC" },
    });
  }

  async findOne(id: number): Promise<Warehouse> {
    const warehouse = await this.warehouseRepository.findOne({ where: { id } });
    if (!warehouse) {
      throw new NotFoundException(`Warehouse with ID ${id} not found`);
    }
    return warehouse;
  }

  async create(dto: CreateWarehouseDto): Promise<Warehouse> {
    // Check code uniqueness
    const existing = await this.warehouseRepository.findOne({
      where: { code: dto.code },
    });
    if (existing) {
      throw new BadRequestException(`Warehouse code "${dto.code}" already exists`);
    }
    const warehouse = this.warehouseRepository.create(dto);
    return this.warehouseRepository.save(warehouse);
  }

  async update(id: number, dto: UpdateWarehouseDto): Promise<Warehouse> {
    const warehouse = await this.findOne(id);
    if (dto.code && dto.code !== warehouse.code) {
      const existing = await this.warehouseRepository.findOne({
        where: { code: dto.code },
      });
      if (existing) {
        throw new BadRequestException(`Warehouse code "${dto.code}" already exists`);
      }
    }
    Object.assign(warehouse, dto);
    return this.warehouseRepository.save(warehouse);
  }

  async remove(id: number): Promise<void> {
    const warehouse = await this.findOne(id);
    await this.warehouseRepository.remove(warehouse);
  }

  async getStats(): Promise<{ totalWarehouses: number; activeWarehouses: number }> {
    const totalWarehouses = await this.warehouseRepository.count();
    const activeWarehouses = await this.warehouseRepository.count({
      where: { isActive: true },
    });
    return { totalWarehouses, activeWarehouses };
  }
}
