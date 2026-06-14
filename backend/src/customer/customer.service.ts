import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Customer } from "./customer.entity";
import { CreateCustomerDto, UpdateCustomerDto } from "./dto/customer.dto";
import { EventsGateway } from "../websocket/events.gateway";

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    private eventsGateway: EventsGateway,
  ) {}

  async findAll(query?: {
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    data: Customer[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.customerRepository.createQueryBuilder("customer");
    if (query?.search) {
      qb.where(
        "customer.name LIKE :search OR customer.phone LIKE :search OR customer.email LIKE :search",
        { search: `%${query.search}%` },
      );
    }
    qb.orderBy("customer.name", "ASC");

    const total = await qb.getCount();
    const data = await qb.skip(skip).take(limit).getMany();

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<Customer> {
    const customer = await this.customerRepository.findOne({ where: { id } });
    if (!customer) {
      throw new NotFoundException(`Customer with ID ${id} not found`);
    }
    return customer;
  }

  async findOrCreate(data: {
    name?: string;
    phone?: string;
    email?: string;
  }): Promise<Customer> {
    // Try to find existing customer by phone or email
    if (data.phone) {
      const existing = await this.customerRepository.findOne({
        where: { phone: data.phone },
      });
      if (existing) return existing;
    }
    if (data.email) {
      const existing = await this.customerRepository.findOne({
        where: { email: data.email },
      });
      if (existing) return existing;
    }
    // If name provided and it's not "Walk-in", create new customer
    if (data.name && data.name !== "Walk-in Customer") {
      return this.create({
        name: data.name,
        phone: data.phone,
        email: data.email,
      });
    }
    // Return walk-in customer
    return this.getWalkInCustomer();
  }

  async getWalkInCustomer(): Promise<Customer> {
    let walkIn = await this.customerRepository.findOne({
      where: { name: "Walk-in Customer" },
    });
    if (!walkIn) {
      walkIn = this.customerRepository.create({ name: "Walk-in Customer" });
      await this.customerRepository.save(walkIn);
    }
    return walkIn;
  }

  async create(createDto: CreateCustomerDto): Promise<Customer> {
    const customer = this.customerRepository.create(createDto);
    const saved = await this.customerRepository.save(customer);
    this.eventsGateway.broadcastAll("customer:created", saved);
    return saved;
  }

  async update(id: number, updateDto: UpdateCustomerDto): Promise<Customer> {
    const customer = await this.findOne(id);
    Object.assign(customer, updateDto);
    const saved = await this.customerRepository.save(customer);
    this.eventsGateway.broadcastAll("customer:updated", saved);
    return saved;
  }

  async remove(id: number): Promise<void> {
    const customer = await this.findOne(id);
    if (customer.name === "Walk-in Customer") {
      throw new BadRequestException("Cannot delete Walk-in Customer");
    }
    await this.customerRepository.remove(customer);
    this.eventsGateway.broadcastAll("customer:deleted", { id });
  }

  async updatePurchaseStats(id: number, amount: number): Promise<void> {
    await this.customerRepository
      .createQueryBuilder()
      .update(Customer)
      .set({
        totalPurchases: () => `totalPurchases + ${amount}`,
        totalOrders: () => `totalOrders + 1`,
      })
      .where("id = :id", { id })
      .execute();
  }
}
