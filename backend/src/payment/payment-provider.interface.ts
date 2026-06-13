/**
 * Payment Provider Interface
 * All payment gateways implement this contract
 */
export interface CheckoutSession {
  id: string;
  url: string;
  status: "pending" | "completed" | "expired" | "cancelled";
  expiresAt: Date;
}

export interface SubscriptionDetails {
  id: string;
  status: "active" | "cancelled" | "past_due" | "trialing";
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  paymentMethod?: string;
}

export interface WebhookEvent {
  type: string;
  data: any;
  gateway: string;
}

export abstract class PaymentProvider {
  abstract readonly name: string;
  abstract readonly slug: string;

  /**
   * Create a checkout session for a subscription
   */
  abstract createCheckout(params: {
    organizationId: number;
    organizationEmail: string;
    planSlug: string;
    billingCycle: "monthly" | "yearly";
    priceAmount: number;
    currency: string;
    successUrl: string;
    cancelUrl: string;
  }): Promise<CheckoutSession>;

  /**
   * Verify and parse a webhook payload
   */
  abstract verifyWebhook(
    payload: any,
    signature: string,
  ): Promise<WebhookEvent>;

  /**
   * Cancel a subscription
   */
  abstract cancelSubscription(
    externalSubscriptionId: string,
  ): Promise<SubscriptionDetails>;

  /**
   * Get subscription status
   */
  abstract getSubscription(
    externalSubscriptionId: string,
  ): Promise<SubscriptionDetails>;
}
