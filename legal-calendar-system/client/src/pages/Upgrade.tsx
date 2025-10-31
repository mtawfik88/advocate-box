import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Clock, CreditCard } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const planDetails: Record<string, any> = {
  essential: {
    name: "Essential",
    price: 49,
    features: ["Up to 50 active cases", "5 GB storage", "Email support"]
  },
  professional: {
    name: "Professional",
    price: 99,
    features: ["Unlimited cases", "50 GB storage", "Priority support", "Client portal"]
  },
  enterprise: {
    name: "Enterprise",
    price: 199,
    features: ["Everything in Professional", "Unlimited storage", "24/7 support", "Dedicated manager"]
  }
};

export default function Upgrade() {
  const [, navigate] = useLocation();
  const [loading, setLoading] = useState(false);

  const { data: status } = trpc.subscriptionStatus.getStatus.useQuery();
  const createCheckoutMutation = trpc.stripe.createCheckoutSession.useMutation();

  const currentPlan = status?.planType || "professional";
  const plan = planDetails[currentPlan];
  const daysRemaining = status?.daysRemaining || 0;

  const handleAddPayment = async () => {
    setLoading(true);
    try {
      const baseUrl = window.location.origin;
      
      const result = await createCheckoutMutation.mutateAsync({
        planType: currentPlan as "essential" | "professional" | "enterprise",
        successUrl: `${baseUrl}/app?payment=success`,
        cancelUrl: `${baseUrl}/upgrade`,
      });

      // Redirect to Stripe Checkout
      if (result.url) {
        window.location.href = result.url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (error: any) {
      console.error("Error creating checkout:", error);
      toast.error(error.message || "Failed to create checkout. Please try again.");
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/app");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-20 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Clock className="h-8 w-8 text-blue-700" />
          </div>
          <h1 className="text-4xl font-black text-slate-900 mb-4">
            {daysRemaining === 0
              ? "Your Trial Has Expired"
              : `${daysRemaining} ${daysRemaining === 1 ? "Day" : "Days"} Remaining`}
          </h1>
          <p className="text-xl text-slate-600">
            Add a payment method to continue using Advocate Box
          </p>
        </div>

        {/* Plan Card */}
        <Card className="mb-8 border-2 border-blue-700">
          <CardHeader className="text-center pb-8">
            <Badge className="mx-auto mb-4 bg-blue-700 text-white px-6 py-2">
              YOUR PLAN
            </Badge>
            <CardTitle className="text-3xl font-extrabold text-slate-900 mb-2">
              {plan.name}
            </CardTitle>
            <CardDescription className="text-base">
              Continue with full access to all features
            </CardDescription>
            <div className="mt-6">
              <span className="text-5xl font-black text-blue-700">
                ${plan.price}
              </span>
              <span className="text-xl text-slate-600">/month</span>
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Features */}
            <div className="bg-slate-50 rounded-lg p-6">
              <h3 className="font-bold text-slate-900 mb-4">What's Included:</h3>
              <ul className="space-y-3">
                {plan.features.map((feature: string, index: number) => (
                  <li key={index} className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                    <span className="text-slate-700">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Payment Button */}
            <Button
              onClick={handleAddPayment}
              disabled={loading}
              className="w-full py-6 text-lg font-bold bg-gradient-to-r from-blue-700 to-blue-900 hover:shadow-xl disabled:opacity-50"
            >
              <CreditCard className="h-5 w-5 mr-2" />
              {loading ? "Redirecting to Payment..." : "Add Payment Method"}
            </Button>

            {/* Back Button */}
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={loading}
              className="w-full"
            >
              Back to Dashboard
            </Button>

            {/* Info */}
            <div className="text-center text-sm text-slate-500 space-y-2">
              <p>💳 Secure payment powered by Stripe</p>
              <p>🔒 Cancel anytime, no questions asked</p>
              <p>💯 30-day money-back guarantee</p>
            </div>
          </CardContent>
        </Card>

        {/* Want to change plan? */}
        <div className="text-center">
          <p className="text-slate-600 mb-4">Want to change your plan?</p>
          <Button
            variant="link"
            onClick={() => navigate("/select-plan")}
            className="text-blue-700"
          >
            View All Plans →
          </Button>
        </div>
      </div>
    </div>
  );
}

