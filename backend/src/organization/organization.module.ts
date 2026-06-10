import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Organization } from "./organization.entity";
import { SubscriptionPlan } from "./subscription-plan.entity";
import { OrganizationSubscription } from "./organization-subscription.entity";
import { TeamInvitation } from "./team-invitation.entity";
import { User } from "../auth/user.entity";
import { OrganizationService } from "./organization.service";
import { OrganizationController } from "./organization.controller";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Organization,
      SubscriptionPlan,
      OrganizationSubscription,
      TeamInvitation,
      User,
    ]),
  ],
  controllers: [OrganizationController],
  providers: [OrganizationService],
  exports: [OrganizationService],
})
export class OrganizationModule {}
