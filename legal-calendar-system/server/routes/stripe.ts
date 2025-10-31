import { router, protectedProcedure, publicProcedure } from "../_core/trpc";
import { z } from "zod";
import Stripe from "stripe";
import { TRPCError } from "@trpc/server";
import * as db from "../db";

// Initialize Stripe only if secret key is available
const getStripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY environment variable is not set");
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2024-12-18.acacia",
  });
};

export const stripeRouter = router({
  /**
   * Start free trial without payment method
   */
  startFreeTrial: protectedProcedure
    .input(
      z.object({
        planType: z.enum(["essential", "professional", "enterprise"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Check if user already has a subscription
        const existingSubscription = await db.getUserSubscription(ctx.user.id);
        
        if (existingSubscription) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "You already have an active subscription",
          });
        }

        // Calculate trial end date (14 days from now)
        const trialEndsAt = new Date();
        trialEndsAt.setDate(trialEndsAt.getDate() + 14);

        const startDate = new Date();
        const currentPeriodEnd = new Date(trialEndsAt);

        // Create trial subscription in database
        await db.createOrUpdateSubscription({
          userId: ctx.user.id,
          firmId: ctx.user.firmId,
          planType: input.planType,
          status: "trial",
          stripeSubscriptionId: "", // Empty for trial
          stripeCustomerId: "", // Empty for trial
          startDate,
          currentPeriodStart: startDate,
          currentPeriodEnd,
          trialEndsAt,
        });

        return {
          success: true,
          trialEndsAt,
          message: "Free trial started successfully",
        };
      } catch (error: any) {
        console.error("Start trial error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to start trial",
        });
      }
    }),

  /**
   * Create a Stripe Checkout session for subscription (after trial or for paid signup)
   */
  createCheckoutSession: protectedProcedure
    .input(
      z.object({
        planType: z.enum(["essential", "professional", "enterprise"]),
        successUrl: z.string(),
        cancelUrl: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        // Get or create Stripe customer
        const stripe = getStripe();
        let stripeCustomerId = ctx.user.stripeCustomerId;

        if (!stripeCustomerId) {
          const customer = await stripe.customers.create({
            email: ctx.user.email || undefined,
            name: ctx.user.name || undefined,
            metadata: {
              userId: ctx.user.id,
              firmId: ctx.user.firmId,
            },
          });
          stripeCustomerId = customer.id;

          // Update user with Stripe customer ID
          await db.updateUser(ctx.user.id, {
            stripeCustomerId,
          });
        }

        // Get plan details
        const planPrices: Record<string, number> = {
          essential: 4900, // $49.00 in cents
          professional: 9900, // $99.00
          enterprise: 19900, // $199.00
        };

        const planNames: Record<string, string> = {
          essential: "Essential Plan",
          professional: "Professional Plan",
          enterprise: "Enterprise Plan",
        };

        // Create Checkout Session
        const session = await stripe.checkout.sessions.create({
          customer: stripeCustomerId,
          payment_method_types: ["card"],
          line_items: [
            {
              price_data: {
                currency: "usd",
                product_data: {
                  name: planNames[input.planType],
                  description: `Advocate Box ${planNames[input.planType]} - Monthly Subscription`,
                },
                unit_amount: planPrices[input.planType],
                recurring: {
                  interval: "month",
                },
              },
              quantity: 1,
            },
          ],
          mode: "subscription",
          success_url: input.successUrl,
          cancel_url: input.cancelUrl,
          subscription_data: {
            metadata: {
              userId: ctx.user.id,
              firmId: ctx.user.firmId,
              planType: input.planType,
            },
          },
          metadata: {
            userId: ctx.user.id,
            firmId: ctx.user.firmId,
            planType: input.planType,
          },
        });

        return {
          sessionId: session.id,
          url: session.url,
        };
      } catch (error: any) {
        console.error("Stripe checkout error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to create checkout session",
        });
      }
    }),

  /**
   * Get current user's subscription status
   */
  getSubscription: protectedProcedure.query(async ({ ctx }) => {
    try {
      const subscription = await db.getUserSubscription(ctx.user.id);
      return subscription;
    } catch (error) {
      return null;
    }
  }),

  /**
   * Cancel subscription
   */
  cancelSubscription: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const stripe = getStripe();
      const subscription = await db.getUserSubscription(ctx.user.id);

      if (!subscription || !subscription.stripeSubscriptionId) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No active subscription found",
        });
      }

      // Cancel at period end (don't cancel immediately)
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });

      // Update in database
      await db.updateSubscription(subscription.id, {
        status: "canceled",
        canceledAt: new Date(),
      });

      return {
        success: true,
        message: "Subscription will be canceled at the end of the billing period",
      };
    } catch (error: any) {
      console.error("Cancel subscription error:", error);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error.message || "Failed to cancel subscription",
      });
    }
  }),

  /**
   * Get customer portal URL for managing subscription
   */
  createPortalSession: protectedProcedure
    .input(
      z.object({
        returnUrl: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        const stripe = getStripe();
        const subscription = await db.getUserSubscription(ctx.user.id);

        if (!subscription || !subscription.stripeCustomerId) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "No subscription found",
          });
        }

        const session = await stripe.billingPortal.sessions.create({
          customer: subscription.stripeCustomerId,
          return_url: input.returnUrl,
        });

        return {
          url: session.url,
        };
      } catch (error: any) {
        console.error("Portal session error:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error.message || "Failed to create portal session",
        });
      }
    }),
});

