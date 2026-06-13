import { Injectable, Logger } from "@nestjs/common";
import {
  PaymentProvider,
  CheckoutSession,
  SubscriptionDetails,
  WebhookEvent,
} from "./payment-provider.interface";

@Injectable()
export class PayPalProvider extends PaymentProvider {
  readonly name = "PayPal";
  readonly slug = "paypal";
  private readonly logger = new Logger(PayPalProvider.name);

  private getConfig(): {
    clientId: string;
    clientSecret: string;
    webhookId: string;
    sandbox: boolean;
  } {
    return {
      clientId: process.env.PAYPAL_CLIENT_ID || "",
      clientSecret: process.env.PAYPAL_CLIENT_SECRET || "",
      webhookId: process.env.PAYPAL_WEBHOOK_ID || "",
      sandbox: process.env.PAYPAL_SANDBOX !== "false",
    };
  }

  private getBaseUrl(): string {
    const config = this.getConfig();
    return config.sandbox
      ? "https://api-m.sandbox.paypal.com"
      : "https://api-m.paypal.com";
  }

  private async getAccessToken(): Promise<string> {
    const config = this.getConfig();
    const auth = Buffer.from(
      `${config.clientId}:${config.clientSecret}`,
    ).toString("base64");

    const response = await fetch(`${this.getBaseUrl()}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });

    const data = await response.json();
    return data.access_token;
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

    if (!config.clientId || !config.clientSecret) {
      this.logger.warn("PayPal credentials not configured — using demo mode");
      return this.createDemoSession(params);
    }

    try {
      const accessToken = await this.getAccessToken();
      const intervalUnit = params.billingCycle === "yearly" ? "YEAR" : "MONTH";

      // Create a product
      const productRes = await fetch(
        `${this.getBaseUrl()}/v1/catalogs/products`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: `InventoryMS ${params.planSlug} Plan`,
            type: "SERVICE",
          }),
        },
      );
      const product = await productRes.json();

      // Create a billing plan
      const planRes = await fetch(`${this.getBaseUrl()}/v1/billing/plans`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          product_id: product.id,
          name: `InventoryMS ${params.planSlug} - ${params.billingCycle}`,
          billing_cycles: [
            {
              frequency: { interval_unit: intervalUnit, interval_count: 1 },
              tenure_type: "REGULAR",
              sequence: 1,
              pricing_scheme: {
                fixed_price: {
                  value: params.priceAmount.toFixed(2),
                  currency_code: params.currency.toUpperCase(),
                },
              },
            },
          ],
          payment_preferences: {
            auto_bill_outstanding: true,
            setup_fee_failure_action: "CONTINUE",
            payment_failure_threshold: 3,
          },
        }),
      });
      const plan = await planRes.json();

      // Create subscription
      const subRes = await fetch(
        `${this.getBaseUrl()}/v1/billing/subscriptions`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            plan_id: plan.id,
            custom_id: `org_${params.organizationId}_plan_${params.planSlug}`,
            application_context: {
              brand_name: "InventoryMS",
              locale: "en-US",
              shipping_preference: "NO_SHIPPING",
              user_action: "SUBSCRIBE_NOW",
              return_url: params.successUrl,
              cancel_url: params.cancelUrl,
            },
          }),
        },
      );
      const subscription = await subRes.json();

      const approvalUrl = subscription.links?.find(
        (l: any) => l.rel === "approve",
      )?.href;

      return {
        id: subscription.id,
        url: approvalUrl || params.successUrl,
        status: "pending",
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      };
    } catch (error) {
      this.logger.error("PayPal checkout creation failed", error);
      throw error;
    }
  }

  async verifyWebhook(payload: any, signature: string): Promise<WebhookEvent> {
    const config = this.getConfig();

    if (!config.clientId) {
      return {
        type: payload.event_type || "BILLING.SUBSCRIPTION.ACTIVATED",
        data: payload,
        gateway: "paypal",
      };
    }

    // In production, verify webhook signature with PayPal API
    return {
      type: payload.event_type,
      data: payload.resource,
      gateway: "paypal",
    };
  }

  async cancelSubscription(
    externalSubscriptionId: string,
  ): Promise<SubscriptionDetails> {
    const config = this.getConfig();

    if (!config.clientId) {
      return {
        id: externalSubscriptionId,
        status: "cancelled",
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(),
        cancelAtPeriodEnd: true,
      };
    }

    const accessToken = await this.getAccessToken();
    await fetch(
      `${this.getBaseUrl()}/v1/billing/subscriptions/${externalSubscriptionId}/cancel`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason: "Customer requested cancellation" }),
      },
    );

    return {
      id: externalSubscriptionId,
      status: "cancelled",
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(),
      cancelAtPeriodEnd: true,
    };
  }

  async getSubscription(
    externalSubscriptionId: string,
  ): Promise<SubscriptionDetails> {
    const config = this.getConfig();

    if (!config.clientId) {
      return {
        id: externalSubscriptionId,
        status: "active",
        currentPeriodStart: new Date(),
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        cancelAtPeriodEnd: false,
      };
    }

    const accessToken = await this.getAccessToken();
    const res = await fetch(
      `${this.getBaseUrl()}/v1/billing/subscriptions/${externalSubscriptionId}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    const sub = await res.json();

    return {
      id: sub.id,
      status: sub.status === "ACTIVE" ? "active" : "cancelled",
      currentPeriodStart: new Date(sub.start_time),
      currentPeriodEnd: new Date(
        sub.billing_info?.next_billing_time || Date.now(),
      ),
      cancelAtPeriodEnd: false,
    };
  }

  private createDemoSession(params: any): CheckoutSession {
    return {
      id: `demo_paypal_${Date.now()}`,
      url: `${params.successUrl}?subscription_id=demo_paypal_${Date.now()}&gateway=paypal`,
      status: "pending",
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    };
  }
}
