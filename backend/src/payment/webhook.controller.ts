import {
  Controller,
  Post,
  Param,
  Req,
  Res,
  Headers,
  RawBodyRequest,
} from "@nestjs/common";
import { Request, Response } from "express";
import { PaymentService } from "./payment.service";

@Controller("api/webhooks")
export class WebhookController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post(":gateway")
  async handleWebhook(
    @Param("gateway") gateway: string,
    @Req() req: RawBodyRequest<Request>,
    @Headers("stripe-signature") stripeSignature: string,
    @Res() res: Response,
  ) {
    try {
      const signature =
        stripeSignature ||
        (req.headers["paypal-transmission-sig"] as string) ||
        "";
      const result = await this.paymentService.handleWebhook(
        gateway,
        req.body,
        signature,
      );
      res.json(result);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
}
