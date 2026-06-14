import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Supplier } from "./supplier.entity";
import { CreateSupplierDto, UpdateSupplierDto } from "./dto/supplier.dto";
import { EventsGateway } from "../websocket/events.gateway";

@Injectable()
export class SupplierService {
  constructor(
    @InjectRepository(Supplier)
    private supplierRepository: Repository<Supplier>,
    private eventsGateway: EventsGateway,
  ) {}

  async findAll(query?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: Supplier[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.supplierRepository
      .createQueryBuilder("supplier")
      .leftJoinAndSelect("supplier.items", "items");

    if (query?.search) {
      qb.where("supplier.name LIKE :search", { search: `%${query.search}%` });
    }

    qb.orderBy("supplier.name", "ASC");

    const total = await qb.getCount();
    const data = await qb.skip(skip).take(limit).getMany();

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<Supplier> {
    const supplier = await this.supplierRepository.findOne({
      where: { id },
      relations: ["items"],
    });
    if (!supplier) {
      throw new NotFoundException(`Supplier with ID ${id} not found`);
    }
    return supplier;
  }

  async create(createDto: CreateSupplierDto): Promise<Supplier> {
    const supplier = this.supplierRepository.create(createDto);
    const saved = await this.supplierRepository.save(supplier);
    this.eventsGateway.broadcastAll("supplier:created", saved);
    return saved;
  }

  async update(id: number, updateDto: UpdateSupplierDto): Promise<Supplier> {
    const supplier = await this.findOne(id);
    Object.assign(supplier, updateDto);
    const saved = await this.supplierRepository.save(supplier);
    this.eventsGateway.broadcastAll("supplier:updated", saved);
    return saved;
  }

  async remove(id: number): Promise<void> {
    const supplier = await this.findOne(id);
    if (supplier.items && supplier.items.length > 0) {
      throw new BadRequestException(
        `Cannot delete supplier "${supplier.name}" — it has ${supplier.items.length} item(s) assigned. Reassign or remove them first.`,
      );
    }
    await this.supplierRepository.remove(supplier);
    this.eventsGateway.broadcastAll("supplier:deleted", { id });
  }
}
