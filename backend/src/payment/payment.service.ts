import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  OnModuleInit,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PaymentGateway } from "./payment-gateway.entity";
import { OrganizationSubscription } from "../organization/organization-subscription.entity";
import { Organization } from "../organization/organization.entity";
import { SubscriptionPlan } from "../organization/subscription-plan.entity";
import { StripeProvider } from "./stripe.provider";
import { PayPalProvider } from "./paypal.provider";
import { PaymentProvider, CheckoutSession } from "./payment-provider.interface";

@Injectable()
export class PaymentService implements OnModuleInit {
  private readonly logger = new Logger(PaymentService.name);
  private providers: Map<string, PaymentProvider> = new Map();

  constructor(
    @InjectRepository(PaymentGateway)
    private gatewayRepository: Repository<PaymentGateway>,
    @InjectRepository(OrganizationSubscription)
    private subscriptionRepository: Repository<OrganizationSubscription>,
    @InjectRepository(Organization)
    private orgRepository: Repository<Organization>,
    @InjectRepository(SubscriptionPlan)
    private planRepository: Repository<SubscriptionPlan>,
    private stripeProvider: StripeProvider,
    private paypalProvider: PayPalProvider,
  ) {
    this.providers.set("stripe", stripeProvider);
    this.providers.set("paypal", paypalProvider);
  }

  async onModuleInit() {
    await this.seedDefaultGateways();
  }

  // ─── Gateway Management (Admin) ───

  async findAllGateways(): Promise<PaymentGateway[]> {
    return this.gatewayRepository.find({ order: { sortOrder: "ASC" } });
  }

  async getEnabledGateways(): Promise<PaymentGateway[]> {
    return this.gatewayRepository.find({
      where: { isEnabled: true, isActive: true },
      order: { sortOrder: "ASC" },
    });
  }

  async seedDefaultGateways(): Promise<void> {
    const defaults = [
      {
        slug: "stripe",
        name: "Stripe",
        description: "Credit cards, Apple Pay, Google Pay, bank debits",
        icon: "stripe",
        isEnabled: true,
        sortOrder: 1,
      },
      {
        slug: "paypal",
        name: "PayPal",
        description: "PayPal balance, credit cards, bank accounts",
        icon: "paypal",
        isEnabled: false,
        sortOrder: 2,
      },
      {
        slug: "razorpay",
        name: "Razorpay",
        description: "UPI, cards, net banking (India)",
        icon: "razorpay",
        isEnabled: false,
        isActive: false,
        sortOrder: 3,
      },
    ];

    for (const gw of defaults) {
      const existing = await this.gatewayRepository.findOne({
        where: { slug: gw.slug },
      });
      if (!existing) {
        await this.gatewayRepository.save(this.gatewayRepository.create(gw));
      }
    }
  }

  async toggleGateway(
    slug: string,
    isEnabled: boolean,
  ): Promise<PaymentGateway> {
    const gateway = await this.gatewayRepository.findOne({ where: { slug } });
    if (!gateway)
      throw new NotFoundException(`Payment gateway "${slug}" not found`);
    gateway.isEnabled = isEnabled;
    return this.gatewayRepository.save(gateway);
  }

  async updateGateway(
    slug: string,
    updates: Partial<PaymentGateway>,
  ): Promise<PaymentGateway> {
    const gateway = await this.gatewayRepository.findOne({ where: { slug } });
    if (!gateway)
      throw new NotFoundException(`Payment gateway "${slug}" not found`);
    Object.assign(gateway, updates);
    return this.gatewayRepository.save(gateway);
  }

  // ─── Checkout Flow ───

  async createCheckout(params: {
    organizationId: number;
    planSlug: string;
    billingCycle: "monthly" | "yearly";
    gatewaySlug: string;
    successUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutSession> {
    // Validate gateway is enabled
    const gateway = await this.gatewayRepository.findOne({
      where: { slug: params.gatewaySlug, isEnabled: true },
    });
    if (!gateway) {
      throw new BadRequestException(
        `Payment gateway "${params.gatewaySlug}" is not available`,
      );
    }

    // Get plan details
    const plan = await this.planRepository.findOne({
      where: { slug: params.planSlug },
    });
    if (!plan)
      throw new BadRequestException(`Plan "${params.planSlug}" not found`);

    // Get organization
    const org = await this.orgRepository.findOne({
      where: { id: params.organizationId },
    });
    if (!org) throw new NotFoundException("Organization not found");

    // Get provider
    const provider = this.providers.get(params.gatewaySlug);
    if (!provider) {
      throw new BadRequestException(
        `Payment provider "${params.gatewaySlug}" not implemented`,
      );
    }

    // Calculate price
    const priceAmount =
      params.billingCycle === "yearly"
        ? Number(plan.priceYearly)
        : Number(plan.priceMonthly);

    if (priceAmount === 0) {
      throw new BadRequestException("Free plan does not require payment");
    }

    // Create checkout session
    const session = await provider.createCheckout({
      organizationId: org.id,
      organizationEmail: org.email,
      planSlug: params.planSlug,
      billingCycle: params.billingCycle,
      priceAmount,
      currency: org.currency || "USD",
      successUrl: params.successUrl,
      cancelUrl: params.cancelUrl,
    });

    this.logger.log(
      `Checkout created: org=${org.id}, plan=${params.planSlug}, gateway=${params.gatewaySlug}, session=${session.id}`,
    );

    return session;
  }

  // ─── Webhook Processing ───

  async handleWebhook(
    gatewaySlug: string,
    payload: any,
    signature: string,
  ): Promise<{ received: boolean }> {
    const provider = this.providers.get(gatewaySlug);
    if (!provider) {
      throw new BadRequestException(`Unknown gateway: ${gatewaySlug}`);
    }

    const event = await provider.verifyWebhook(payload, signature);
    this.logger.log(`Webhook received: ${gatewaySlug}/${event.type}`);

    // Handle subscription activation
    if (
      event.type === "checkout.session.completed" || // Stripe
      event.type === "BILLING.SUBSCRIPTION.ACTIVATED" // PayPal
    ) {
      await this.activateSubscription(event.data, gatewaySlug);
    }

    // Handle subscription cancellation
    if (
      event.type === "customer.subscription.deleted" || // Stripe
      event.type === "BILLING.SUBSCRIPTION.CANCELLED" // PayPal
    ) {
      await this.handleCancellation(event.data, gatewaySlug);
    }

    return { received: true };
  }

  // Simulate webhook for demo mode
  async simulatePayment(params: {
    organizationId: number;
    planSlug: string;
    billingCycle: "monthly" | "yearly";
    gatewaySlug: string;
  }): Promise<{ success: boolean }> {
    const plan = await this.planRepository.findOne({
      where: { slug: params.planSlug },
    });
    if (!plan) throw new BadRequestException("Plan not found");

    const org = await this.orgRepository.findOne({
      where: { id: params.organizationId },
    });
    if (!org) throw new NotFoundException("Organization not found");

    const priceAmount =
      params.billingCycle === "yearly"
        ? Number(plan.priceYearly)
        : Number(plan.priceMonthly);

    // Update organization plan
    org.planSlug = params.planSlug;
    org.maxUsers = plan.maxUsers;
    org.maxProducts = plan.maxProducts;
    (org as any).trialEndsAt = null; // Clear trial
    await this.orgRepository.save(org);

    // Create subscription record
    const now = new Date();
    const periodEnd = new Date(now);
    if (params.billingCycle === "yearly") {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    } else {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    }

    // Cancel any existing active subscriptions
    await this.subscriptionRepository.update(
      { organizationId: params.organizationId, status: "active" },
      { status: "cancelled", cancelledAt: now },
    );

    const subscription = this.subscriptionRepository.create({
      organizationId: params.organizationId,
      planSlug: params.planSlug,
      billingCycle: params.billingCycle,
      pricePaid: priceAmount,
      status: "active",
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      autoRenew: true,
    });
    await this.subscriptionRepository.save(subscription);

    this.logger.log(
      `Demo payment processed: org=${params.organizationId}, plan=${params.planSlug}, gateway=${params.gatewaySlug}`,
    );

    return { success: true };
  }

  // ─── Subscription Queries ───

  async getOrgSubscriptions(
    orgId: number,
  ): Promise<OrganizationSubscription[]> {
    return this.subscriptionRepository.find({
      where: { organizationId: orgId },
      order: { createdAt: "DESC" },
    });
  }

  async getActiveSubscription(
    orgId: number,
  ): Promise<OrganizationSubscription | null> {
    return this.subscriptionRepository.findOne({
      where: { organizationId: orgId, status: "active" },
    });
  }

  // ─── Private Helpers ───

  private async activateSubscription(
    data: any,
    gateway: string,
  ): Promise<void> {
    // Extract org ID from metadata
    let orgId: number | undefined;
    let planSlug: string | undefined;

    if (gateway === "stripe") {
      orgId = parseInt(data.metadata?.organizationId);
      planSlug = data.metadata?.planSlug;
    } else if (gateway === "paypal") {
      const customId = data.custom_id || "";
      const match = customId.match(/org_(\d+)_plan_(\w+)/);
      if (match) {
        orgId = parseInt(match[1]);
        planSlug = match[2];
      }
    }

    if (!orgId || !planSlug) {
      this.logger.error("Could not extract org/plan from webhook data");
      return;
    }

    const plan = await this.planRepository.findOne({
      where: { slug: planSlug },
    });
    if (!plan) return;

    const org = await this.orgRepository.findOne({ where: { id: orgId } });
    if (!org) return;

    // Update org plan
    org.planSlug = planSlug;
    org.maxUsers = plan.maxUsers;
    org.maxProducts = plan.maxProducts;
    (org as any).trialEndsAt = null;
    await this.orgRepository.save(org);

    // Create subscription record
    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);

    await this.subscriptionRepository.update(
      { organizationId: orgId, status: "active" },
      { status: "cancelled", cancelledAt: now },
    );

    const subscription = this.subscriptionRepository.create({
      organizationId: orgId,
      planSlug,
      billingCycle: "monthly",
      pricePaid: Number(plan.priceMonthly),
      status: "active",
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      autoRenew: true,
    });
    await this.subscriptionRepository.save(subscription);

    this.logger.log(`Subscription activated: org=${orgId}, plan=${planSlug}`);
  }

  private async handleCancellation(data: any, gateway: string): Promise<void> {
    // Mark subscription as cancelled
    // The org stays on the plan until the period ends
    this.logger.log(`Subscription cancellation received from ${gateway}`);
  }
}
