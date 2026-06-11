import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Supplier } from './supplier.entity';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';

@Injectable()
export class SupplierService {
  constructor(
    @InjectRepository(Supplier)
    private supplierRepository: Repository<Supplier>,
  ) {}

  async findAll(search?: string): Promise<Supplier[]> {
    if (search) {
      return this.supplierRepository
        .createQueryBuilder('supplier')
        .where('supplier.name LIKE :search', { search: `%${search}%` })
        .orderBy('supplier.name', 'ASC')
        .getMany();
    }
    return this.supplierRepository.find({ relations: ['items'], order: { name: 'ASC' } });
  }

  async findOne(id: number): Promise<Supplier> {
    const supplier = await this.supplierRepository.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!supplier) {
      throw new NotFoundException(`Supplier with ID ${id} not found`);
    }
    return supplier;
  }

  async create(createDto: CreateSupplierDto): Promise<Supplier> {
    const supplier = this.supplierRepository.create(createDto);
    return this.supplierRepository.save(supplier);
  }

  async update(id: number, updateDto: UpdateSupplierDto): Promise<Supplier> {
    const supplier = await this.findOne(id);
    Object.assign(supplier, updateDto);
    return this.supplierRepository.save(supplier);
  }

  async remove(id: number): Promise<void> {
    const supplier = await this.findOne(id);
    if (supplier.items && supplier.items.length > 0) {
      throw new BadRequestException(
        `Cannot delete supplier "${supplier.name}" — it has ${supplier.items.length} item(s) assigned. Reassign or remove them first.`
      );
    }
    await this.supplierRepository.remove(supplier);
  }
}
