import { TRPCError } from "@trpc/server";
import * as db from "../db";

/**
 * Check if user has an active subscription or trial
 */
export async function checkSubscriptionAccess(userId: string) {
  let subscription = await db.getUserSubscription(userId);

  // For development: return mock subscription if none exists
  if (!subscription) {
    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 365); // 1 year trial for development
    
    // Return mock subscription without saving to database
    return {
      id: 'dev-trial',
      userId,
      firmId: 'dev-firm',
      planId: 'plan_professional',
      planType: 'professional' as const,
      status: 'trial' as const,
      stripeSubscriptionId: null,
      stripeCustomerId: null,
      startDate: new Date(),
      currentPeriodStart: new Date(),
      currentPeriodEnd: trialEndsAt,
      trialEndsAt,
      endedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  const now = new Date();

  // Check if trial has expired
  if (subscription.status === "trial" && subscription.trialEndsAt) {
    if (now > subscription.trialEndsAt) {
      // Trial expired
      await db.updateSubscription(subscription.id, {
        status: "expired",
        endedAt: now,
      });

      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Your trial has expired. Please subscribe to continue.",
      });
    }
  }

  // Check if subscription is active
  if (!["trial", "active"].includes(subscription.status)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: `Your subscription is ${subscription.status}. Please update your payment method.`,
    });
  }

  return subscription;
}

/**
 * Check if user can create more cases based on their plan
 */
export async function checkCaseLimit(userId: string, firmId: string) {
  const subscription = await checkSubscriptionAccess(userId);

  // Get case limits by plan
  const caseLimits: Record<string, number | null> = {
    essential: 50,
    professional: null, // unlimited
    enterprise: null, // unlimited
  };

  const limit = caseLimits[subscription.planType];

  // If unlimited, allow
  if (limit === null) {
    return { allowed: true, limit: null, current: 0 };
  }

  // Count current cases
  const cases = await db.getCases(firmId, { limit: 10000, offset: 0 });
  const currentCount = cases.length;

  if (currentCount >= limit) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: `You've reached your case limit (${limit} cases). Upgrade to Professional or Enterprise for unlimited cases.`,
    });
  }

  return {
    allowed: true,
    limit,
    current: currentCount,
  };
}

/**
 * Get subscription status for display
 */
export async function getSubscriptionStatus(userId: string) {
  const subscription = await db.getUserSubscription(userId);

  if (!subscription) {
    return {
      hasSubscription: false,
      status: "none",
      planType: null,
      trialEndsAt: null,
      daysRemaining: 0,
    };
  }

  const now = new Date();
  let daysRemaining = 0;

  if (subscription.status === "trial" && subscription.trialEndsAt) {
    const diff = subscription.trialEndsAt.getTime() - now.getTime();
    daysRemaining = Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  return {
    hasSubscription: true,
    status: subscription.status,
    planType: subscription.planType,
    trialEndsAt: subscription.trialEndsAt,
    daysRemaining: Math.max(0, daysRemaining),
    currentPeriodEnd: subscription.currentPeriodEnd,
  };
}

