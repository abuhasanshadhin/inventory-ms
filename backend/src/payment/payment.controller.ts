import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Req,
  UseGuards,
  ForbiddenException,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard, Roles } from "../auth/roles.guard";
import { PaymentService } from "./payment.service";

@Controller("api/payments")
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  // ─── Gateway Management (Super Admin) ───

  @Get("gateways")
  @Roles("super_admin")
  getGateways() {
    return this.paymentService.findAllGateways();
  }

  @Get("gateways/enabled")
  getEnabledGateways() {
    return this.paymentService.getEnabledGateways();
  }

  @Put("gateways/:slug/toggle")
  @Roles("super_admin")
  toggleGateway(
    @Param("slug") slug: string,
    @Body() body: { isEnabled: boolean },
  ) {
    return this.paymentService.toggleGateway(slug, body.isEnabled);
  }

  @Put("gateways/:slug")
  @Roles("super_admin")
  updateGateway(
    @Param("slug") slug: string,
    @Body()
    body: { isEnabled?: boolean; description?: string; sortOrder?: number },
  ) {
    return this.paymentService.updateGateway(slug, body);
  }

  // ─── Checkout Flow ───

  @Post("checkout")
  async createCheckout(
    @Body()
    body: {
      planSlug: string;
      billingCycle: "monthly" | "yearly";
      gatewaySlug: string;
    },
    @Req() req,
  ) {
    if (!req.user.organizationId) {
      throw new ForbiddenException("You need an organization to subscribe");
    }

    const appUrl =
      process.env.APP_URL || req.headers.origin || "http://localhost:3000";

    return this.paymentService.createCheckout({
      organizationId: req.user.organizationId,
      planSlug: body.planSlug,
      billingCycle: body.billingCycle,
      gatewaySlug: body.gatewaySlug,
      successUrl: `${appUrl}/team?tab=subscription&status=success`,
      cancelUrl: `${appUrl}/team?tab=subscription&status=cancelled`,
    });
  }

  // ─── Demo Payment (for testing without real gateways) ───

  @Post("demo-checkout")
  async demoCheckout(
    @Body()
    body: {
      planSlug: string;
      billingCycle: "monthly" | "yearly";
      gatewaySlug: string;
    },
    @Req() req,
  ) {
    if (!req.user.organizationId) {
      throw new ForbiddenException("You need an organization to subscribe");
    }

    return this.paymentService.simulatePayment({
      organizationId: req.user.organizationId,
      planSlug: body.planSlug,
      billingCycle: body.billingCycle,
      gatewaySlug: body.gatewaySlug,
    });
  }

  // ─── Subscription Queries ───

  @Get("subscriptions")
  async getSubscriptions(@Req() req) {
    if (!req.user.organizationId) return [];
    return this.paymentService.getOrgSubscriptions(req.user.organizationId);
  }

  @Get("subscriptions/active")
  async getActiveSubscription(@Req() req) {
    if (!req.user.organizationId) return null;
    return this.paymentService.getActiveSubscription(req.user.organizationId);
  }
}
