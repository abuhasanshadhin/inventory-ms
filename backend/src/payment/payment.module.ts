import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { PaymentGateway } from "./payment-gateway.entity";
import { OrganizationSubscription } from "../organization/organization-subscription.entity";
import { Organization } from "../organization/organization.entity";
import { SubscriptionPlan } from "../organization/subscription-plan.entity";
import { OrganizationModule } from "../organization/organization.module";
import { PaymentService } from "./payment.service";
import { PaymentController } from "./payment.controller";
import { WebhookController } from "./webhook.controller";
import { StripeProvider } from "./stripe.provider";
import { PayPalProvider } from "./paypal.provider";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PaymentGateway,
      OrganizationSubscription,
      Organization,
      SubscriptionPlan,
    ]),
    OrganizationModule,
  ],
  controllers: [PaymentController, WebhookController],
  providers: [PaymentService, StripeProvider, PayPalProvider],
  exports: [PaymentService],
})
export class PaymentModule {}
