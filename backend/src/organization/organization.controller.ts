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
import { OrganizationService } from "./organization.service";
import {
  CreateOrganizationDto,
  UpdateOrganizationDto,
} from "./dto/organization.dto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard, Roles } from "../auth/roles.guard";

@Controller("api/organizations")
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrganizationController {
  constructor(private readonly orgService: OrganizationService) {}

  // ─── Onboarding (self-service org creation for new users) ───

  @Post("onboard")
  @Roles("super_admin", "org_admin", "manager", "staff")
  onboard(@Body() createDto: CreateOrganizationDto, @Request() req) {
    return this.orgService.onboardOrganization(req.user.id, createDto);
  }

  // ─── Super Admin Endpoints ───

  @Get()
  @Roles("super_admin")
  findAll(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("search") search?: string,
    @Query("isActive") isActive?: string,
    @Query("planSlug") planSlug?: string,
  ) {
    return this.orgService.findAll({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      search,
      isActive: isActive !== undefined ? isActive === "true" : undefined,
      planSlug,
    });
  }

  @Get("stats")
  @Roles("super_admin")
  getOrgStats() {
    return this.orgService.getOrgStats();
  }

  @Get("plans")
  getPlans() {
    return this.orgService.getSubscriptionPlans();
  }

  @Get(":id")
  async findOne(@Param("id", ParseIntPipe) id: number, @Request() req) {
    // Org admins can view their own org; super admins can view any
    if (!req.user.isSuperAdmin && req.user.organizationId !== id) {
      throw new ForbiddenException("You can only view your own organization");
    }
    return this.orgService.findOne(id);
  }

  @Get(":id/detail")
  async getOrgDetail(@Param("id", ParseIntPipe) id: number, @Request() req) {
    if (!req.user.isSuperAdmin && req.user.organizationId !== id) {
      throw new ForbiddenException("Access denied");
    }
    return this.orgService.getOrgDetail(id);
  }

  @Post()
  @Roles("super_admin")
  create(
    @Body()
    body: {
      createDto: CreateOrganizationDto;
      adminEmail: string;
      adminPassword: string;
      adminName?: string;
    },
  ) {
    return this.orgService.create(
      body.createDto,
      body.adminEmail,
      body.adminPassword,
      body.adminName,
    );
  }

  @Put(":id")
  async update(
    @Param("id", ParseIntPipe) id: number,
    @Body() updateDto: UpdateOrganizationDto,
    @Request() req,
  ) {
    if (!req.user.isSuperAdmin && req.user.organizationId !== id) {
      throw new ForbiddenException("You can only update your own organization");
    }
    // Only super admins can change certain fields
    if (!req.user.isSuperAdmin) {
      delete (updateDto as any).isActive;
      delete (updateDto as any).planSlug;
    }
    return this.orgService.update(id, updateDto);
  }

  @Delete(":id")
  @Roles("super_admin")
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.orgService.remove(id);
  }

  // ─── Plan Management (Super Admin) ───

  @Put(":id/plan")
  @Roles("super_admin")
  updatePlan(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: { planSlug: string },
  ) {
    return this.orgService.updatePlan(id, body.planSlug);
  }

  @Put(":id/toggle-active")
  @Roles("super_admin")
  toggleActive(@Param("id", ParseIntPipe) id: number) {
    return this.orgService.toggleOrgActive(id);
  }

  // ─── Team Management (Org Admin) ───

  @Get(":id/team")
  async getTeamMembers(@Param("id", ParseIntPipe) id: number, @Request() req) {
    if (!req.user.isSuperAdmin && req.user.organizationId !== id) {
      throw new ForbiddenException("Access denied");
    }
    return this.orgService.getTeamMembers(id);
  }

  @Post(":id/team/invite")
  async inviteMember(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: { email: string; role?: string; fullName?: string },
    @Request() req,
  ) {
    if (!req.user.isSuperAdmin && req.user.organizationId !== id) {
      throw new ForbiddenException("Access denied");
    }
    if (req.user.role !== "org_admin" && !req.user.isSuperAdmin) {
      throw new ForbiddenException("Only admins can invite members");
    }
    return this.orgService.inviteMember(
      id,
      body.email,
      body.role || "staff",
      body.fullName,
    );
  }

  @Put(":id/team/:userId/role")
  async updateMemberRole(
    @Param("id", ParseIntPipe) id: number,
    @Param("userId", ParseIntPipe) userId: number,
    @Body() body: { role: string },
    @Request() req,
  ) {
    if (!req.user.isSuperAdmin && req.user.organizationId !== id) {
      throw new ForbiddenException("Access denied");
    }
    if (req.user.role !== "org_admin" && !req.user.isSuperAdmin) {
      throw new ForbiddenException("Only admins can change roles");
    }
    return this.orgService.updateMemberRole(id, userId, body.role);
  }

  @Delete(":id/team/:userId")
  async removeMember(
    @Param("id", ParseIntPipe) id: number,
    @Param("userId", ParseIntPipe) userId: number,
    @Request() req,
  ) {
    if (!req.user.isSuperAdmin && req.user.organizationId !== id) {
      throw new ForbiddenException("Access denied");
    }
    if (req.user.role !== "org_admin" && !req.user.isSuperAdmin) {
      throw new ForbiddenException("Only admins can remove members");
    }
    return this.orgService.removeMember(id, userId);
  }
}
