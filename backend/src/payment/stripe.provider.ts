import { Injectable, Logger } from "@nestjs/common";
import {
  PaymentProvider,
  CheckoutSession,
  SubscriptionDetails,
  WebhookEvent,
} from "./payment-provider.interface";

@Injectable()
export class StripeProvider extends PaymentProvider {
  readonly name = "Stripe";
  readonly slug = "stripe";
  private readonly logger = new Logger(StripeProvider.name);

  private getConfig(): { secretKey: string; webhookSecret: string } {
    return {
      secretKey: process.env.STRIPE_SECRET_KEY || "",
      webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || "",
    };
  }

  async createCheckout(params: {
    organizationId: number;
    organizationEmail: string;
    planSlug: string;
    billingCycle: "monthly" | "yearly";
    priceAmount: number;
    currency: string;
    successUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutSession> {
    const config = this.getConfig();

    if (!config.secretKey) {
      // Demo mode — simulate a checkout session
      this.logger.warn("Stripe secret key not configured — using demo mode");
      return this.createDemoSession(params);
    }

    try {
      // Dynamic import to avoid crash when stripe is not installed
      const stripe = new (require("stripe"))(config.secretKey);

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        payment_method_types: ["card"],
        customer_email: params.organizationEmail,
        line_items: [
          {
            price_data: {
              currency: params.currency.toLowerCase(),
              product_data: {
                name: `InventoryMS ${params.planSlug} Plan`,
                description: `${params.billingCycle} subscription`,
              },
              unit_amount: Math.round(params.priceAmount * 100),
              recurring: {
                interval: params.billingCycle === "yearly" ? "year" : "month",
              },
            },
            quantity: 1,
          },
        ],
        metadata: {
          organizationId: params.organizationId.toString(),
          planSlug: params.planSlug,
          billingCycle: params.billingCycle,
        },
        success_url: params.successUrl,
        cancel_url: params.cancelUrl,
        expires_at: Math.floor(Date.now() / 1000) + 1800, // 30 minutes
      });

      return {
        id: session.id,
        url: session.url,
        status: "pending",
        expiresAt: new Date(session.expires_at * 1000),
      };
    } catch (error) {
      this.logger.error("Stripe checkout creation failed", error);
      throw error;
    }
  }

  async verifyWebhook(payload: any, signature: string): Promise<WebhookEvent> {
    const config = this.getConfig();

    if (!config.webhookSecret) {
      // Demo mode — pass through
      return {
        type: payload.type || "checkout.session.completed",
        data: payload,
        gateway: "stripe",
      };
    }

    try {
      const stripe = new (require("stripe"))(config.secretKey);
      const event = stripe.webhooks.constructEvent(
        payload,
        signature,
        config.webhookSecret,
      );
      return {
        type: event.type,
        data: event.data.object,
        gateway: "stripe",
      };
    } catch (error) {
      this.logger.error("Stripe webhook verification failed", error);
      throw error;
    }
  }

  async cancelSubscription(
    externalSubscriptionId: string,
  ): Promise<SubscriptionDetails> {
    const config = this.getConfig();

    if (!config.secretKey) {
      return {
        id: externalSubscriptionId,
        status: "cancelled",
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
        cancelAtPeriodEnd: true,
      };
    }

    const stripe = new (require("stripe"))(config.secretKey);
    const subscription = await stripe.subscriptions.update(
      externalSubscriptionId,
      {
        cancel_at_period_end: true,
      },
    );

    return this.mapSubscription(subscription);
  }

  async getSubscription(
    externalSubscriptionId: string,
  ): Promise<SubscriptionDetails> {
    const config = this.getConfig();

    if (!config.secretKey) {
      return {
        id: externalSubscriptionId,
        status: "active",
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        cancelAtPeriodEnd: false,
      };
    }

    const stripe = new (require("stripe"))(config.secretKey);
    const subscription = await stripe.subscriptions.retrieve(
      externalSubscriptionId,
    );
    return this.mapSubscription(subscription);
  }

  private mapSubscription(sub: any): SubscriptionDetails {
    return {
      id: sub.id,
      status: sub.status,
      currentPeriodStart: new Date(sub.current_period_start * 1000),
      currentPeriodEnd: new Date(sub.current_period_end * 1000),
      cancelAtPeriodEnd: sub.cancel_at_period_end,
    };
  }

  private createDemoSession(params: any): CheckoutSession {
    return {
      id: `demo_stripe_${Date.now()}`,
      url: `${params.successUrl}?session_id=demo_stripe_${Date.now()}&gateway=stripe`,
      status: "pending",
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    };
  }
}
