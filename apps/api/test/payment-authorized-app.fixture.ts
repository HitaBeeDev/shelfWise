import { CacheInvalidationService } from "../src/cache/cache-invalidation.service.js";
import {
  type AuthorizationRequest,
  PaymentGateway,
} from "../src/modules/payments/payment-gateway.js";
import { EmailQueue } from "../src/queues/email.queue.js";
import { PaymentsQueue } from "../src/queues/payments.queue.js";
import { stripeTestApp, stripeTestModule } from "./setup/stripe-test-app.js";

export async function startAuthorizationApp(
  secret: string,
  isCancelFailing: () => boolean,
  cancellations: string[],
  captures: string[],
  emails: string[],
  invalidations: string[][],
) {
  const gateway = {
    authorize: (req: AuthorizationRequest) =>
      Promise.resolve({ paymentIntentId: `pi_${req.orderId}`, clientSecret: "secret_x" }),
    cancelAuthorization: (paymentIntentId: string) => {
      if (isCancelFailing()) return Promise.reject(new Error("Stripe unreachable"));
      cancellations.push(paymentIntentId);
      return Promise.resolve();
    },
  };

  const builder = stripeTestModule(secret)
    .overrideProvider(PaymentGateway)
    .useValue(gateway)
    .overrideProvider(PaymentsQueue)
    .useValue({
      enqueueCapture: (orderId: string) => (captures.push(orderId), Promise.resolve()),
    })
    .overrideProvider(EmailQueue)
    .useValue({
      enqueue: (name: string, orderId: string) => (
        emails.push(`${name}:${orderId}`),
        Promise.resolve()
      ),
    })
    .overrideProvider(CacheInvalidationService)
    .useValue({
      invalidate: (tags: string[]) => (invalidations.push([...tags]), Promise.resolve()),
    });
  return stripeTestApp(builder);
}
