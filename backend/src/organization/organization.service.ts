import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource } from "typeorm";
import * as bcrypt from "bcryptjs";
import { Organization } from "./organization.entity";
import { User } from "../auth/user.entity";
import { SubscriptionPlan } from "./subscription-plan.entity";
import {
  CreateOrganizationDto,
  UpdateOrganizationDto,
} from "./dto/organization.dto";

@Injectable()
export class OrganizationService {
  constructor(
    @InjectRepository(Organization)
    private orgRepository: Repository<Organization>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(SubscriptionPlan)
    private planRepository: Repository<SubscriptionPlan>,
    private dataSource: DataSource,
  ) {}

  async findAll(query?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
    planSlug?: string;
  }): Promise<{
    data: Organization[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const qb = this.orgRepository.createQueryBuilder("org");

    if (query?.search) {
      qb.where("org.name LIKE :search OR org.slug LIKE :search", {
        search: `%${query.search}%`,
      });
    }
    if (query?.isActive !== undefined) {
      qb.andWhere("org.isActive = :isActive", { isActive: query.isActive });
    }
    if (query?.planSlug) {
      qb.andWhere("org.planSlug = :planSlug", { planSlug: query.planSlug });
    }

    qb.orderBy("org.createdAt", "DESC");

    const total = await qb.getCount();
    const data = await qb.skip(skip).take(limit).getMany();

    return { data, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number): Promise<Organization> {
    const org = await this.orgRepository.findOne({ where: { id } });
    if (!org) throw new NotFoundException(`Organization ${id} not found`);
    return org;
  }

  async findBySlug(slug: string): Promise<Organization> {
    const org = await this.orgRepository.findOne({ where: { slug } });
    if (!org) throw new NotFoundException(`Organization "${slug}" not found`);
    return org;
  }

  async create(
    createDto: CreateOrganizationDto,
    adminEmail: string,
    adminPassword: string,
    adminName?: string,
  ): Promise<{ organization: Organization; token: string }> {
    // Check slug uniqueness
    const existing = await this.orgRepository.findOne({
      where: { slug: createDto.slug },
    });
    if (existing)
      throw new ConflictException("Organization slug already taken");

    // Check email uniqueness for admin
    const existingUser = await this.userRepository.findOne({
      where: { email: adminEmail },
    });
    if (existingUser) throw new ConflictException("Email already registered");

    // Create organization with free plan limits
    const freePlan = await this.planRepository.findOne({
      where: { slug: "free" },
    });
    const org = this.orgRepository.create({
      ...createDto,
      maxUsers: freePlan?.maxUsers || 2,
      maxProducts: freePlan?.maxProducts || 100,
      planSlug: "free",
      currency: createDto.currency || "USD",
      timezone: createDto.timezone || "UTC",
    });
    const savedOrg = await this.orgRepository.save(org);

    // Create admin user for this org
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const adminUser = this.userRepository.create({
      email: adminEmail,
      username: adminEmail.split("@")[0],
      password: hashedPassword,
      fullName: adminName,
      organizationId: savedOrg.id,
      role: "org_admin",
      isActive: true,
    });
    await this.userRepository.save(adminUser);

    return { organization: savedOrg, token: "" };
  }

  /**
   * Self-service onboarding: create an organization for an already-authenticated user
   * who does not yet belong to one.
   */
  async onboardOrganization(
    userId: number,
    createDto: CreateOrganizationDto,
  ): Promise<{ organization: Organization }> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    if (user.organizationId) {
      throw new BadRequestException("You already belong to an organization");
    }

    // Check slug uniqueness
    const existing = await this.orgRepository.findOne({
      where: { slug: createDto.slug },
    });
    if (existing)
      throw new ConflictException("Organization slug already taken");

    // Create organization with free plan limits
    const freePlan = await this.planRepository.findOne({
      where: { slug: "free" },
    });
    const org = this.orgRepository.create({
      ...createDto,
      maxUsers: freePlan?.maxUsers || 2,
      maxProducts: freePlan?.maxProducts || 100,
      planSlug: "free",
      currency: createDto.currency || "USD",
      timezone: createDto.timezone || "UTC",
    });
    const savedOrg = await this.orgRepository.save(org);

    // Link the existing user to this org as admin
    user.organizationId = savedOrg.id;
    user.role = "org_admin";
    await this.userRepository.save(user);

    return { organization: savedOrg };
  }

  async update(
    id: number,
    updateDto: UpdateOrganizationDto,
  ): Promise<Organization> {
    const org = await this.findOne(id);
    Object.assign(org, updateDto);
    return this.orgRepository.save(org);
  }

  async remove(id: number): Promise<void> {
    const org = await this.findOne(id);
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      // Step 1: Delete child records linked via parent FK (no direct organizationId)
      await queryRunner.query(
        `DELETE FROM "sale_item" WHERE "saleId" IN (SELECT id FROM "sale" WHERE "organizationId" = $1)`,
        [id],
      );
      await queryRunner.query(
        `DELETE FROM "purchase_item" WHERE "purchaseId" IN (SELECT id FROM "purchase" WHERE "organizationId" = $1)`,
        [id],
      );

      // Step 2: Delete entities with direct organizationId column
      const orgScopedTables = [
        "stock_adjustment",
        "item_variation",
        "inventory_batch",
        "inventory_item",
        "sale",
        "purchase",
        "category",
        "customer",
        "supplier",
        "warehouse",
        "team_invitation",
        "organization_subscription",
      ];
      for (const table of orgScopedTables) {
        await queryRunner.query(
          `DELETE FROM "${table}" WHERE "organizationId" = $1`,
          [id],
        );
      }

      // Step 3: Delete users in this org
      await queryRunner.query(
        `DELETE FROM "user" WHERE "organizationId" = $1`,
        [id],
      );

      // Step 4: Delete the organization itself
      await queryRunner.query(`DELETE FROM "organization" WHERE "id" = $1`, [
        id,
      ]);
      await queryRunner.commitTransaction();
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async getOrgStats(): Promise<{
    totalOrgs: number;
    activeOrgs: number;
    newThisMonth: number;
    totalUsers: number;
    revenue: number;
  }> {
    const totalOrgs = await this.orgRepository.count();
    const activeOrgs = await this.orgRepository.count({
      where: { isActive: true },
    });
    const totalUsers = await this.userRepository.count();
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);
    const newThisMonth = await this.orgRepository
      .createQueryBuilder("org")
      .where("org.createdAt >= :date", { date: thisMonth })
      .getCount();

    // Calculate MRR from active paid plans
    const allOrgs = await this.orgRepository.find({
      where: { isActive: true },
    });
    let revenue = 0;
    for (const org of allOrgs) {
      const plan = await this.planRepository.findOne({
        where: { slug: org.planSlug },
      });
      if (plan) {
        revenue += Number(plan.priceMonthly) || 0;
      }
    }

    return { totalOrgs, activeOrgs, newThisMonth, totalUsers, revenue };
  }

  async inviteMember(
    organizationId: number,
    email: string,
    role: string,
    fullName?: string,
  ): Promise<{ message: string; userId: number }> {
    // Check org exists and get it
    const org = await this.findOne(organizationId);

    // Check user limit
    const currentMembers = await this.userRepository.count({
      where: { organizationId },
    });
    if (currentMembers >= org.maxUsers) {
      throw new BadRequestException(
        `Organization has reached the maximum of ${org.maxUsers} users. Upgrade your plan to add more.`,
      );
    }

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });
    if (existingUser) {
      if (existingUser.organizationId === organizationId) {
        throw new ConflictException(
          "User is already a member of this organization",
        );
      }
      // User exists in another org - add them here with a new password
      const tempPassword = this.generateTempPassword();
      const hashedPassword = await bcrypt.hash(tempPassword, 10);
      existingUser.organizationId = organizationId;
      existingUser.role = role;
      existingUser.password = hashedPassword;
      existingUser.fullName = fullName || existingUser.fullName;
      await this.userRepository.save(existingUser);
      return {
        message: `User added. Temporary password: ${tempPassword}`,
        userId: existingUser.id,
      };
    }

    // Create new user
    const tempPassword = this.generateTempPassword();
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    const newUser = this.userRepository.create({
      email,
      username: email.split("@")[0],
      password: hashedPassword,
      fullName: fullName,
      organizationId,
      role,
      isActive: true,
    });
    await this.userRepository.save(newUser);
    return {
      message: `User created. Temporary password: ${tempPassword}`,
      userId: newUser.id,
    };
  }

  async removeMember(organizationId: number, userId: number): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    if (user.organizationId !== organizationId)
      throw new BadRequestException("User is not in this organization");
    if (user.role === "org_admin")
      throw new BadRequestException("Cannot remove the organization admin");

    // Deactivate instead of removing
    user.isActive = false;
    await this.userRepository.save(user);
  }

  async updateMemberRole(
    organizationId: number,
    userId: number,
    role: string,
  ): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException("User not found");
    if (user.organizationId !== organizationId)
      throw new BadRequestException("User is not in this organization");

    user.role = role;
    return this.userRepository.save(user);
  }

  async getTeamMembers(organizationId: number): Promise<User[]> {
    return this.userRepository.find({
      where: { organizationId },
      select: [
        "id",
        "email",
        "fullName",
        "role",
        "isActive",
        "lastLoginAt",
        "createdAt",
      ],
      order: { createdAt: "ASC" },
    });
  }

  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return this.planRepository.find({
      where: { isActive: true },
      order: { sortOrder: "ASC" },
    });
  }

  async getPlanBySlug(slug: string): Promise<SubscriptionPlan | null> {
    return this.planRepository.findOne({ where: { slug } });
  }

  private generateTempPassword(): string {
    const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let password = "";
    for (let i = 0; i < 10; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  async updatePlan(
    organizationId: number,
    planSlug: string,
  ): Promise<Organization> {
    const org = await this.findOne(organizationId);
    const plan = await this.getPlanBySlug(planSlug);
    if (!plan) throw new BadRequestException(`Plan "${planSlug}" not found`);

    org.planSlug = planSlug;
    org.maxUsers = plan.maxUsers;
    org.maxProducts = plan.maxProducts;

    // Set trial end date for paid plans (14-day trial)
    if (plan.priceMonthly > 0 && !org.trialEndsAt) {
      const trialEnd = new Date();
      trialEnd.setDate(trialEnd.getDate() + 14);
      org.trialEndsAt = trialEnd;
    }

    return this.orgRepository.save(org);
  }

  async toggleOrgActive(organizationId: number): Promise<Organization> {
    const org = await this.findOne(organizationId);
    org.isActive = !org.isActive;
    return this.orgRepository.save(org);
  }

  async getOrgDetail(id: number): Promise<any> {
    const org = await this.findOne(id);
    const memberCount = await this.userRepository.count({
      where: { organizationId: id },
    });
    const plan = await this.getPlanBySlug(org.planSlug);
    return {
      ...org,
      memberCount,
      plan,
    };
  }
}
