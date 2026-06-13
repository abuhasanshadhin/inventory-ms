import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Category } from "./category.entity";
import { CreateCategoryDto, UpdateCategoryDto } from "./dto/category.dto";

@Injectable()
export class CategoryService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  /**
   * Returns all top-level categories with nested children (tree structure).
   * When search is provided, returns flat results matching the name.
   */
  async findAll(search?: string): Promise<Category[]> {
    if (search) {
      const results = await this.categoryRepository
        .createQueryBuilder("category")
        .leftJoinAndSelect("category.children", "children")
        .where("category.name LIKE :search", { search: `%${search}%` })
        .orderBy("category.name", "ASC")
        .getMany();
      return results;
    }

    // Build tree: fetch all, then nest
    const all = await this.categoryRepository.find({
      relations: ["items", "children", "children.items"],
      order: { name: "ASC" },
    });

    // Return only top-level categories (parentId is null); children are nested
    return all.filter((c) => !c.parentId);
  }

  /**
   * Returns flat list of all categories (for dropdowns / searchable).
   */
  async findAllFlat(search?: string): Promise<Category[]> {
    if (search) {
      return this.categoryRepository
        .createQueryBuilder("category")
        .leftJoinAndSelect("category.parent", "parent")
        .where("category.name LIKE :search", { search: `%${search}%` })
        .orderBy("category.name", "ASC")
        .getMany();
    }
    return this.categoryRepository.find({
      relations: ["parent"],
      order: { name: "ASC" },
    });
  }

  async findOne(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ["items", "children", "children.items", "parent"],
    });
    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }
    return category;
  }

  async findChildren(parentId: number): Promise<Category[]> {
    return this.categoryRepository.find({
      where: { parentId },
      relations: ["items"],
      order: { name: "ASC" },
    });
  }

  async create(createDto: CreateCategoryDto): Promise<Category> {
    // Validate parent exists if parentId is provided
    if (createDto.parentId) {
      const parent = await this.categoryRepository.findOne({
        where: { id: createDto.parentId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent category with ID ${createDto.parentId} not found`,
        );
      }
      // Prevent nesting beyond 2 levels (no sub-sub-categories)
      if (parent.parentId) {
        throw new BadRequestException(
          "Cannot create subcategory under a subcategory. Only 2 levels supported.",
        );
      }
    }
    const category = this.categoryRepository.create(createDto);
    return this.categoryRepository.save(category);
  }

  async update(id: number, updateDto: UpdateCategoryDto): Promise<Category> {
    const category = await this.findOne(id);

    // Prevent setting parentId to self
    if (updateDto.parentId === id) {
      throw new BadRequestException("A category cannot be its own parent.");
    }

    // Validate parent exists if parentId is being changed
    if (updateDto.parentId) {
      const parent = await this.categoryRepository.findOne({
        where: { id: updateDto.parentId },
      });
      if (!parent) {
        throw new NotFoundException(
          `Parent category with ID ${updateDto.parentId} not found`,
        );
      }
      if (parent.parentId) {
        throw new BadRequestException(
          "Cannot move a category under a subcategory. Only 2 levels supported.",
        );
      }
    }

    Object.assign(category, updateDto);
    return this.categoryRepository.save(category);
  }

  async remove(id: number): Promise<void> {
    const category = await this.findOne(id);

    // Block deletion if items are directly assigned
    if (category.items && category.items.length > 0) {
      throw new BadRequestException(
        `Cannot delete category "${category.name}" — it has ${category.items.length} item(s) assigned. Reassign or remove them first.`,
      );
    }

    // Block deletion if it has children (subcategories)
    if (category.children && category.children.length > 0) {
      throw new BadRequestException(
        `Cannot delete category "${category.name}" — it has ${category.children.length} subcategory(ies). Remove them first.`,
      );
    }

    await this.categoryRepository.remove(category);
  }
}
