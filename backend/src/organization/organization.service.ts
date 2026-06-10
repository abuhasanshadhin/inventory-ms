import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Organization } from './organization.entity';
import { User } from '../auth/user.entity';
import { SubscriptionPlan } from './subscription-plan.entity';
import { CreateOrganizationDto, UpdateOrganizationDto } from './dto/organization.dto';

@Injectable()
export class OrganizationService {
  constructor(
    @InjectRepository(Organization)
    private orgRepository: Repository<Organization>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(SubscriptionPlan)
    private planRepository: Repository<SubscriptionPlan>,
  ) {}

  async findAll(): Promise<Organization[]> {
    return this.orgRepository.find({ order: { createdAt: 'DESC' } });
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

  async create(createDto: CreateOrganizationDto, adminEmail: string, adminPassword: string, adminName?: string): Promise<{ organization: Organization; token: string }> {
    // Check slug uniqueness
    const existing = await this.orgRepository.findOne({ where: { slug: createDto.slug } });
    if (existing) throw new ConflictException('Organization slug already taken');

    // Check email uniqueness for admin
    const existingUser = await this.userRepository.findOne({ where: { email: adminEmail } });
    if (existingUser) throw new ConflictException('Email already registered');

    // Create organization with free plan limits
    const freePlan = await this.planRepository.findOne({ where: { slug: 'free' } });
    const org = this.orgRepository.create({
      ...createDto,
      maxUsers: freePlan?.maxUsers || 2,
      maxProducts: freePlan?.maxProducts || 100,
      planSlug: 'free',
      currency: createDto.currency || 'USD',
      timezone: createDto.timezone || 'UTC',
    });
    const savedOrg = await this.orgRepository.save(org);

    // Create admin user for this org
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    const adminUser = this.userRepository.create({
      email: adminEmail,
      username: adminEmail.split('@')[0],
      password: hashedPassword,
      fullName: adminName,
      organizationId: savedOrg.id,
      role: 'org_admin',
      isActive: true,
    });
    await this.userRepository.save(adminUser);

    return { organization: savedOrg, token: '' };
  }

  async update(id: number, updateDto: UpdateOrganizationDto): Promise<Organization> {
    const org = await this.findOne(id);
    Object.assign(org, updateDto);
    return this.orgRepository.save(org);
  }

  async remove(id: number): Promise<void> {
    const org = await this.findOne(id);
    await this.orgRepository.remove(org);
  }

  async getOrgStats(): Promise<{ totalOrgs: number; activeOrgs: number; newThisMonth: number }> {
    const totalOrgs = await this.orgRepository.count();
    const activeOrgs = await this.orgRepository.count({ where: { isActive: true } });
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);
    const newThisMonth = await this.orgRepository
      .createQueryBuilder('org')
      .where('org.createdAt >= :date', { date: thisMonth })
      .getCount();

    return { totalOrgs, activeOrgs, newThisMonth };
  }

  async inviteMember(organizationId: number, email: string, role: string, fullName?: string): Promise<{ message: string; userId: number }> {
    // Check org exists and get it
    const org = await this.findOne(organizationId);

    // Check user limit
    const currentMembers = await this.userRepository.count({ where: { organizationId } });
    if (currentMembers >= org.maxUsers) {
      throw new BadRequestException(`Organization has reached the maximum of ${org.maxUsers} users. Upgrade your plan to add more.`);
    }

    // Check if user already exists
    const existingUser = await this.userRepository.findOne({ where: { email } });
    if (existingUser) {
      if (existingUser.organizationId === organizationId) {
        throw new ConflictException('User is already a member of this organization');
      }
      // User exists in another org - add them here with a new password
      const tempPassword = 'welcome123';
      const hashedPassword = await bcrypt.hash(tempPassword, 10);
      existingUser.organizationId = organizationId;
      existingUser.role = role;
      existingUser.password = hashedPassword;
      existingUser.fullName = fullName || existingUser.fullName;
      await this.userRepository.save(existingUser);
      return { message: `User added. Temporary password: ${tempPassword}`, userId: existingUser.id };
    }

    // Create new user
    const tempPassword = 'welcome123';
    const hashedPassword = await bcrypt.hash(tempPassword, 10);
    const newUser = this.userRepository.create({
      email,
      username: email.split('@')[0],
      password: hashedPassword,
      fullName: fullName,
      organizationId,
      role,
      isActive: true,
    });
    await this.userRepository.save(newUser);
    return { message: `User created. Temporary password: ${tempPassword}`, userId: newUser.id };
  }

  async removeMember(organizationId: number, userId: number): Promise<void> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (user.organizationId !== organizationId) throw new BadRequestException('User is not in this organization');
    if (user.role === 'org_admin') throw new BadRequestException('Cannot remove the organization admin');
    
    // Deactivate instead of removing
    user.isActive = false;
    await this.userRepository.save(user);
  }

  async updateMemberRole(organizationId: number, userId: number, role: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (user.organizationId !== organizationId) throw new BadRequestException('User is not in this organization');
    
    user.role = role;
    return this.userRepository.save(user);
  }

  async getTeamMembers(organizationId: number): Promise<User[]> {
    return this.userRepository.find({
      where: { organizationId },
      select: ['id', 'email', 'fullName', 'role', 'isActive', 'lastLoginAt', 'createdAt'],
      order: { createdAt: 'ASC' },
    });
  }

  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return this.planRepository.find({ where: { isActive: true }, order: { sortOrder: 'ASC' } });
  }
}
