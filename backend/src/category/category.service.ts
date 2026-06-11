import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  async findAll(search?: string): Promise<Category[]> {
    if (search) {
      return this.categoryRepository
        .createQueryBuilder('category')
        .where('category.name LIKE :search', { search: `%${search}%` })
        .orderBy('category.name', 'ASC')
        .getMany();
    }
    return this.categoryRepository.find({ relations: ['items'], order: { name: 'ASC' } });
  }

  async findOne(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }
    return category;
  }

  async create(createDto: CreateCategoryDto): Promise<Category> {
    const category = this.categoryRepository.create(createDto);
    return this.categoryRepository.save(category);
  }

  async update(id: number, updateDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);
    Object.assign(category, updateDto);
    return this.categoryRepository.save(category);
  }

  async remove(id: number): Promise<void> {
    const category = await this.findOne(id);
    if (category.items && category.items.length > 0) {
      throw new BadRequestException(
        `Cannot delete category "${category.name}" — it has ${category.items.length} item(s) assigned. Reassign or remove them first.`
      );
    }
    await this.categoryRepository.remove(category);
  }
}
