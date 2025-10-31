import { Request, Response } from "express";
import Stripe from "stripe";
import * as db from "../db";

// Initialize Stripe lazily
const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY not configured");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2024-12-18.acacia",
  });
};

const getWebhookSecret = () => {
  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    throw new Error("STRIPE_WEBHOOK_SECRET not configured");
  }
  return process.env.STRIPE_WEBHOOK_SECRET;
};

export async function handleStripeWebhook(req: Request, res: Response) {
  const sig = req.headers["stripe-signature"];

  if (!sig) {
    console.error("No stripe signature found");
    return res.status(400).send("No signature");
  }

  let event: Stripe.Event;

  try {
    const stripe = getStripe();
    const webhookSecret = getWebhookSecret();
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err: any) {
    console.error(`Webhook signature verification failed:`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  console.log(`Received Stripe webhook: ${event.type}`);

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutCompleted(session);
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdate(subscription);
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(subscription);
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentSucceeded(invoice);
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentFailed(invoice);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error(`Error processing webhook:`, error);
    res.status(500).send(`Webhook processing error: ${error.message}`);
  }
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;
  const firmId = session.metadata?.firmId;
  const planType = session.metadata?.planType as "essential" | "professional" | "enterprise";

  if (!userId || !firmId || !planType) {
    console.error("Missing metadata in checkout session");
    return;
  }

  const subscriptionId = session.subscription as string;
  const customerId = session.customer as string;

  // Get subscription details from Stripe
  const stripe = getStripe();
  const stripeSubscription = await stripe.subscriptions.retrieve(subscriptionId);

  // Calculate dates
  const startDate = new Date(stripeSubscription.current_period_start * 1000);
  const currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
  const trialEnd = stripeSubscription.trial_end
    ? new Date(stripeSubscription.trial_end * 1000)
    : null;

  // Create or update subscription in database
  await db.createOrUpdateSubscription({
    userId,
    firmId,
    planType,
    status: stripeSubscription.status === "trialing" ? "trial" : "active",
    stripeSubscriptionId: subscriptionId,
    stripeCustomerId: customerId,
    startDate,
    currentPeriodStart: startDate,
    currentPeriodEnd,
    trialEndsAt: trialEnd,
  });

  console.log(`Subscription created for user ${userId}: ${planType}`);
}

async function handleSubscriptionUpdate(subscription: Stripe.Subscription) {
  const userId = subscription.metadata?.userId;

  if (!userId) {
    console.error("No userId in subscription metadata");
    return;
  }

  const currentPeriodStart = new Date(subscription.current_period_start * 1000);
  const currentPeriodEnd = new Date(subscription.current_period_end * 1000);

  let status: "trial" | "active" | "past_due" | "canceled" | "expired";
  
  switch (subscription.status) {
    case "trialing":
      status = "trial";
      break;
    case "active":
      status = "active";
      break;
    case "past_due":
      status = "past_due";
      break;
    case "canceled":
      status = "canceled";
      break;
    case "unpaid":
    case "incomplete":
    case "incomplete_expired":
      status = "expired";
      break;
    default:
      status = "active";
  }

  await db.updateSubscriptionByStripeId(subscription.id, {
    status,
    currentPeriodStart,
    currentPeriodEnd,
  });

  console.log(`Subscription updated for user ${userId}: ${status}`);
}

async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const userId = subscription.metadata?.userId;

  if (!userId) {
    console.error("No userId in subscription metadata");
    return;
  }

  await db.updateSubscriptionByStripeId(subscription.id, {
    status: "expired",
    endedAt: new Date(),
  });

  console.log(`Subscription deleted for user ${userId}`);
}

async function handlePaymentSucceeded(invoice: Stripe.Invoice) {
  const subscriptionId = invoice.subscription as string;
  const customerId = invoice.customer as string;

  if (!subscriptionId) {
    return;
  }

  // Record payment in history
  await db.createPaymentHistory({
    subscriptionId,
    amount: invoice.amount_paid / 100, // Convert from cents
    currency: invoice.currency.toUpperCase(),
    status: "succeeded",
    stripeInvoiceId: invoice.id,
    stripeChargeId: invoice.charge as string,
    receiptUrl: invoice.hosted_invoice_url || undefined,
    paidAt: new Date(invoice.status_transitions.paid_at! * 1000),
  });

  // Update subscription last payment date
  await db.updateSubscriptionByStripeId(subscriptionId, {
    lastPaymentDate: new Date(),
  });

  console.log(`Payment succeeded for subscription ${subscriptionId}`);
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const subscriptionId = invoice.subscription as string;

  if (!subscriptionId) {
    return;
  }

  // Record failed payment
  await db.createPaymentHistory({
    subscriptionId,
    amount: invoice.amount_due / 100,
    currency: invoice.currency.toUpperCase(),
    status: "failed",
    stripeInvoiceId: invoice.id,
    failureReason: "Payment failed",
  });

  // Update subscription status to past_due
  await db.updateSubscriptionByStripeId(subscriptionId, {
    status: "past_due",
  });

  console.log(`Payment failed for subscription ${subscriptionId}`);
}

