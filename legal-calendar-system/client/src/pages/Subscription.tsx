import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Check, 
  CreditCard, 
  Calendar, 
  TrendingUp, 
  AlertCircle,
  ExternalLink,
  Loader2
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { useState } from "react";

const planDetails: Record<string, any> = {
  essential: {
    name: "Essential",
    price: 49,
    caseLimit: 50,
    storage: "5 GB",
    features: ["Up to 50 active cases", "5 GB storage", "Email support", "Calendar & reminders"]
  },
  professional: {
    name: "Professional",
    price: 99,
    caseLimit: null,
    storage: "50 GB",
    features: ["Unlimited cases", "50 GB storage", "Priority support", "Client portal", "Advanced automation"]
  },
  enterprise: {
    name: "Enterprise",
    price: 199,
    caseLimit: null,
    storage: "Unlimited",
    features: ["Everything in Professional", "Unlimited storage", "24/7 support", "Dedicated manager", "Custom integrations"]
  }
};

export default function Subscription() {
  const [, navigate] = useLocation();
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [loadingCancel, setLoadingCancel] = useState(false);

  const { data: status, isLoading } = trpc.subscriptionStatus.getStatus.useQuery();
  const { data: subscription } = trpc.stripe.getSubscription.useQuery();
  const createPortalMutation = trpc.stripe.createPortalSession.useMutation();
  const cancelMutation = trpc.stripe.cancelSubscription.useMutation();

  const handleManagePayment = async () => {
    setLoadingPortal(true);
    try {
      const result = await createPortalMutation.mutateAsync({
        returnUrl: window.location.href,
      });

      if (result.url) {
        window.location.href = result.url;
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to open payment portal");
      setLoadingPortal(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!confirm("Are you sure you want to cancel your subscription? You'll still have access until the end of your billing period.")) {
      return;
    }

    setLoadingCancel(true);
    try {
      await cancelMutation.mutateAsync();
      toast.success("Subscription canceled. You'll have access until the end of your billing period.");
      window.location.reload();
    } catch (error: any) {
      toast.error(error.message || "Failed to cancel subscription");
      setLoadingCancel(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-blue-700" />
      </div>
    );
  }

  if (!status || !status.hasSubscription) {
    return (
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>No Subscription</CardTitle>
            <CardDescription>You don't have an active subscription</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/select-plan")}>
              View Plans
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const plan = planDetails[status.planType || "professional"];
  const isTrial = status.status === "trial";
  const isActive = status.status === "active";
  const isCanceled = status.status === "canceled";

  // Mock case count - in real app, get from API
  const caseCount = 12; // Replace with actual count
  const caseUsagePercent = plan.caseLimit ? (caseCount / plan.caseLimit) * 100 : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Subscription & Billing</h1>
        <p className="text-slate-600">Manage your subscription, view usage, and billing history</p>
      </div>

      {/* Current Plan Card */}
      <Card className="border-2 border-blue-700">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <CardTitle className="text-2xl">{plan.name} Plan</CardTitle>
                {isTrial && (
                  <Badge className="bg-green-100 text-green-800">
                    Free Trial
                  </Badge>
                )}
                {isActive && (
                  <Badge className="bg-blue-100 text-blue-800">
                    Active
                  </Badge>
                )}
                {isCanceled && (
                  <Badge className="bg-red-100 text-red-800">
                    Canceled
                  </Badge>
                )}
              </div>
              <CardDescription>
                {isTrial && status.daysRemaining > 0 && (
                  <span className="text-orange-600 font-semibold">
                    {status.daysRemaining} days remaining in trial
                  </span>
                )}
                {isActive && subscription?.currentPeriodEnd && (
                  <span>
                    Next billing date: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                  </span>
                )}
                {isCanceled && subscription?.currentPeriodEnd && (
                  <span className="text-red-600">
                    Access until: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                  </span>
                )}
              </CardDescription>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-blue-700">${plan.price}</div>
              <div className="text-sm text-slate-600">per month</div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Features */}
          <div>
            <h3 className="font-semibold text-slate-900 mb-3">Plan Features</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {plan.features.map((feature: string, index: number) => (
                <div key={index} className="flex items-start">
                  <Check className="h-5 w-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-slate-700">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-3 pt-4 border-t">
            {isTrial && (
              <Button
                onClick={() => navigate("/upgrade")}
                className="bg-blue-700 hover:bg-blue-800"
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Add Payment Method
              </Button>
            )}
            {isActive && subscription?.stripeCustomerId && (
              <Button
                onClick={handleManagePayment}
                disabled={loadingPortal}
                variant="outline"
              >
                {loadingPortal ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <ExternalLink className="h-4 w-4 mr-2" />
                )}
                Manage Payment Method
              </Button>
            )}
            <Button
              onClick={() => navigate("/select-plan")}
              variant="outline"
            >
              <TrendingUp className="h-4 w-4 mr-2" />
              Change Plan
            </Button>
            {isActive && !isCanceled && (
              <Button
                onClick={handleCancelSubscription}
                disabled={loadingCancel}
                variant="destructive"
              >
                {loadingCancel ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <AlertCircle className="h-4 w-4 mr-2" />
                )}
                Cancel Subscription
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Usage Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Cases Usage */}
        {plan.caseLimit && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Cases Usage</CardTitle>
              <CardDescription>
                {caseCount} of {plan.caseLimit} cases used
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Progress value={caseUsagePercent} className="h-3 mb-2" />
              <p className="text-sm text-slate-600">
                {plan.caseLimit - caseCount} cases remaining
              </p>
              {caseUsagePercent > 80 && (
                <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                  <p className="text-sm text-orange-800">
                    You're approaching your case limit. Consider upgrading to Professional for unlimited cases.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {!plan.caseLimit && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Cases</CardTitle>
              <CardDescription>Unlimited cases</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-700">{caseCount}</div>
              <p className="text-sm text-slate-600 mt-2">Active cases</p>
            </CardContent>
          </Card>
        )}

        {/* Storage Usage */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Storage</CardTitle>
            <CardDescription>{plan.storage} available</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-700">2.3 GB</div>
            <p className="text-sm text-slate-600 mt-2">Used of {plan.storage}</p>
          </CardContent>
        </Card>
      </div>

      {/* Trial Info */}
      {isTrial && (
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-blue-900">
              <Calendar className="h-5 w-5" />
              Free Trial Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-blue-800">
            <p>
              Your free trial gives you full access to all {plan.name} features for 14 days.
            </p>
            <p>
              <strong>Trial ends:</strong> {status.trialEndsAt ? new Date(status.trialEndsAt).toLocaleDateString() : "N/A"}
            </p>
            <p>
              After your trial ends, you'll need to add a payment method to continue using Advocate Box.
            </p>
            <Button
              onClick={() => navigate("/upgrade")}
              className="mt-4 bg-blue-700 hover:bg-blue-800"
            >
              Add Payment Method Now
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Billing History */}
      {isActive && (
        <Card>
          <CardHeader>
            <CardTitle>Billing History</CardTitle>
            <CardDescription>View your past invoices and payments</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 mb-4">
              To view your complete billing history and download invoices, visit the Stripe Customer Portal.
            </p>
            <Button
              onClick={handleManagePayment}
              disabled={loadingPortal}
              variant="outline"
            >
              {loadingPortal ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <ExternalLink className="h-4 w-4 mr-2" />
              )}
              View Billing History
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

