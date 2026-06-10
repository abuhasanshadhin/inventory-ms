import { Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe } from '@nestjs/common';
import { OrganizationService } from './organization.service';
import { CreateOrganizationDto, UpdateOrganizationDto } from './dto/organization.dto';

@Controller('api/organizations')
export class OrganizationController {
  constructor(private readonly orgService: OrganizationService) {}

  @Get()
  findAll() {
    return this.orgService.findAll();
  }

  @Get('stats')
  getOrgStats() {
    return this.orgService.getOrgStats();
  }

  @Get('plans')
  getPlans() {
    return this.orgService.getSubscriptionPlans();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.orgService.findOne(id);
  }

  @Post()
  create(@Body() body: { createDto: CreateOrganizationDto; adminEmail: string; adminPassword: string; adminName?: string }) {
    return this.orgService.create(body.createDto, body.adminEmail, body.adminPassword, body.adminName);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() updateDto: UpdateOrganizationDto) {
    return this.orgService.update(id, updateDto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.orgService.remove(id);
  }

  @Get(':id/team')
  getTeamMembers(@Param('id', ParseIntPipe) id: number) {
    return this.orgService.getTeamMembers(id);
  }

  @Post(':id/team/invite')
  inviteMember(@Param('id', ParseIntPipe) id: number, @Body() body: { email: string; role?: string; fullName?: string }) {
    return this.orgService.inviteMember(id, body.email, body.role || 'staff', body.fullName);
  }

  @Put(':id/team/:userId/role')
  updateMemberRole(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
    @Body() body: { role: string },
  ) {
    return this.orgService.updateMemberRole(id, userId, body.role);
  }

  @Delete(':id/team/:userId')
  removeMember(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.orgService.removeMember(id, userId);
  }
}
