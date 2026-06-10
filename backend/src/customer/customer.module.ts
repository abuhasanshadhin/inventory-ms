import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Customer } from "./customer.entity";
import { CustomerService } from "./customer.service";
import { CustomerController } from "./customer.controller";
import { OrganizationModule } from "../organization/organization.module";

@Module({
  imports: [TypeOrmModule.forFeature([Customer]), OrganizationModule],
  controllers: [CustomerController],
  providers: [CustomerService],
  exports: [CustomerService],
})
export class CustomerModule {}
