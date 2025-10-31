import { router, protectedProcedure } from "../_core/trpc";
import { getSubscriptionStatus } from "../middleware/subscription";

export const subscriptionStatusRouter = router({
  /**
   * Get current user's subscription status with trial info
   */
  getStatus: protectedProcedure.query(async ({ ctx }) => {
    return await getSubscriptionStatus(ctx.user.id);
  }),
});

