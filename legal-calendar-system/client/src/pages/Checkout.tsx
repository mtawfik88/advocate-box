import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, ArrowLeft, CreditCard } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

const planDetails: Record<string, any> = {
  essential: {
    name: "Essential",
    price: 49,
    features: ["Up to 50 active cases", "5 GB storage", "Email support", "Calendar & reminders", "Mobile app access", "Basic reporting"]
  },
  professional: {
    name: "Professional",
    price: 99,
    features: ["Unlimited cases", "50 GB storage", "Priority support", "Client portal", "Team collaboration", "Advanced automation", "Custom reports", "API access"]
  },
  enterprise: {
    name: "Enterprise",
    price: 199,
    features: ["Everything in Professional", "Unlimited storage", "24/7 support", "Dedicated manager", "Custom integrations", "Advanced security", "White-label option", "SLA guarantee"]
  }
};

export default function Checkout() {
  const [, navigate] = useLocation();
  const [selectedPlan, setSelectedPlan] = useState<string>("professional");
  const [loading, setLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  const startTrialMutation = trpc.stripe.startFreeTrial.useMutation();
  const createCheckoutMutation = trpc.stripe.createCheckoutSession.useMutation();

  useEffect(() => {
    // Get plan from URL query params
    const params = new URLSearchParams(window.location.search);
    const plan = params.get("plan");
    if (plan && planDetails[plan]) {
      setSelectedPlan(plan);
    }
  }, []);

  const plan = planDetails[selectedPlan];

  const handleStartTrial = async () => {
    setLoading(true);
    try {
      await startTrialMutation.mutateAsync({
        planType: selectedPlan as "essential" | "professional" | "enterprise",
      });

      toast.success("Free trial started! Enjoy 14 days of full access.");
      
      // Redirect to app
      setTimeout(() => {
        navigate("/app");
      }, 1000);
    } catch (error: any) {
      console.error("Error starting trial:", error);
      toast.error(error.message || "Failed to start trial. Please try again.");
      setLoading(false);
    }
  };

  const handlePayNow = async () => {
    setPaymentLoading(true);
    try {
      const currentUrl = window.location.origin;
      const result = await createCheckoutMutation.mutateAsync({
        planType: selectedPlan as "essential" | "professional" | "enterprise",
        successUrl: `${currentUrl}/app?payment=success`,
        cancelUrl: `${currentUrl}/checkout?plan=${selectedPlan}&payment=canceled`,
      });

      // Redirect to Stripe Checkout
      if (result.url) {
        window.location.href = result.url;
      }
    } catch (error: any) {
      console.error("Error creating checkout:", error);
      toast.error(error.message || "Failed to create checkout session. Please try again.");
      setPaymentLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/select-plan");
  };

  // Check if payment was canceled
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("payment") === "canceled") {
      toast.error("Payment was canceled. You can try again or start a free trial.");
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-20 px-6">
      <div className="max-w-5xl mx-auto">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={handleBack}
          className="mb-8 text-slate-600 hover:text-slate-900"
          disabled={loading || paymentLoading}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Plans
        </Button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Order Summary */}
          <Card className="h-fit">
            <CardHeader>
              <CardTitle className="text-2xl">Order Summary</CardTitle>
              <CardDescription>Review your selected plan</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Plan Details */}
              <div className="border-b pb-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">{plan.name} Plan</h3>
                    <p className="text-sm text-slate-600">Billed monthly</p>
                  </div>
                  <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">
                    ${plan.price}/month
                  </Badge>
                </div>
                <ul className="space-y-2">
                  {plan.features.map((feature: string, index: number) => (
                    <li key={index} className="flex items-start text-sm">
                      <Check className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pricing */}
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="font-bold text-lg">Monthly Price</span>
                  <span className="font-bold text-2xl text-blue-700">${plan.price}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment Options */}
          <div className="space-y-6">
            {/* Free Trial Option */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">Start Free Trial</CardTitle>
                  <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                    Recommended
                  </Badge>
                </div>
                <CardDescription>
                  Try it free for 14 days - No credit card required
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <ul className="space-y-2 text-sm text-green-800">
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-green-600" />
                      Full access to all features for 14 days
                    </li>
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-green-600" />
                      No credit card required
                    </li>
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-green-600" />
                      Cancel anytime, no charges
                    </li>
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-green-600" />
                      Add payment after trial if you love it
                    </li>
                  </ul>
                </div>

                <Button
                  onClick={handleStartTrial}
                  disabled={loading || paymentLoading}
                  className="w-full py-6 text-lg font-bold bg-gradient-to-r from-green-600 to-green-700 hover:shadow-xl disabled:opacity-50"
                >
                  {loading ? "Starting Your Trial..." : "Start Free Trial →"}
                </Button>
              </CardContent>
            </Card>

            {/* Paid Option */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Subscribe Now</CardTitle>
                <CardDescription>
                  Skip the trial and get started immediately
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <ul className="space-y-2 text-sm text-blue-800">
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-blue-600" />
                      Instant access to all features
                    </li>
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-blue-600" />
                      Billed monthly at ${plan.price}/month
                    </li>
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-blue-600" />
                      Cancel anytime
                    </li>
                    <li className="flex items-center">
                      <Check className="h-4 w-4 mr-2 text-blue-600" />
                      Secure payment via Stripe
                    </li>
                  </ul>
                </div>

                <Button
                  onClick={handlePayNow}
                  disabled={loading || paymentLoading}
                  variant="outline"
                  className="w-full py-6 text-lg font-bold border-2 border-blue-700 text-blue-700 hover:bg-blue-50 disabled:opacity-50"
                >
                  {paymentLoading ? (
                    "Redirecting to Payment..."
                  ) : (
                    <>
                      <CreditCard className="h-5 w-5 mr-2" />
                      Pay ${plan.price}/month Now →
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Trust Badges */}
        <div className="mt-12 text-center">
          <div className="flex justify-center items-center gap-8 text-slate-400 text-sm flex-wrap">
            <span>🔒 Secure & Encrypted</span>
            <span>✓ Try Risk-Free</span>
            <span>💯 Cancel Anytime</span>
            <span>⚡ Instant Access</span>
          </div>
        </div>

        {/* Terms */}
        <p className="text-xs text-center text-slate-500 mt-8">
          By continuing, you agree to our{" "}
          <a href="#" className="text-blue-700 hover:underline">
            Terms of Service
          </a>{" "}
          and{" "}
          <a href="#" className="text-blue-700 hover:underline">
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  );
}

