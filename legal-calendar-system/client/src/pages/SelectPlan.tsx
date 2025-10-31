import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";

const plans = [
  {
    id: "essential",
    name: "Essential",
    price: 49,
    description: "Perfect for solo practitioners",
    features: [
      "Up to 50 active cases",
      "5 GB secure storage",
      "Calendar & reminders",
      "Email support",
      "Mobile app access",
      "Basic reporting"
    ],
    popular: false
  },
  {
    id: "professional",
    name: "Professional",
    price: 99,
    description: "For growing law firms",
    features: [
      "Unlimited cases",
      "50 GB secure storage",
      "Advanced automation",
      "Priority support",
      "Client portal",
      "Team collaboration",
      "Custom reports",
      "API access"
    ],
    popular: true
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: 199,
    description: "For large organizations",
    features: [
      "Everything in Professional",
      "Unlimited storage",
      "Dedicated account manager",
      "24/7 phone support",
      "Custom integrations",
      "Advanced security",
      "White-label option",
      "SLA guarantee"
    ],
    popular: false
  }
];

export default function SelectPlan() {
  const [, navigate] = useLocation();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSelectPlan = async (planId: string) => {
    setSelectedPlan(planId);
    setLoading(true);
    
    try {
      // Navigate to checkout with selected plan
      navigate(`/checkout?plan=${planId}`);
    } catch (error) {
      console.error("Error selecting plan:", error);
      setLoading(false);
    }
  };

  const handleSkipTrial = () => {
    // Start with free trial (Essential plan)
    navigate("/app");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-20 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-5xl font-black text-slate-900 mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-slate-600 mb-6">
            Start with a 14-day free trial. No credit card required.
          </p>
          <Button
            variant="outline"
            onClick={handleSkipTrial}
            className="text-blue-700 border-blue-700 hover:bg-blue-50"
          >
            Skip and Start Free Trial →
          </Button>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              className={`relative transition-all hover:shadow-2xl ${
                plan.popular
                  ? "border-2 border-blue-700 scale-105"
                  : "border border-slate-200"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <Badge className="bg-gradient-to-r from-blue-700 to-blue-900 text-white px-6 py-2 text-sm font-bold">
                    MOST POPULAR
                  </Badge>
                </div>
              )}

              <CardHeader className="text-center pb-8 pt-8">
                <CardTitle className="text-3xl font-extrabold text-slate-900 mb-2">
                  {plan.name}
                </CardTitle>
                <CardDescription className="text-base">
                  {plan.description}
                </CardDescription>
                <div className="mt-6">
                  <span className="text-5xl font-black text-blue-700">
                    ${plan.price}
                  </span>
                  <span className="text-xl text-slate-600">/month</span>
                </div>
              </CardHeader>

              <CardContent className="px-6">
                <ul className="space-y-4">
                  {plan.features.map((feature, index) => (
                    <li key={index} className="flex items-start">
                      <Check className="h-5 w-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter className="px-6 pb-8">
                <Button
                  onClick={() => handleSelectPlan(plan.id)}
                  disabled={loading && selectedPlan === plan.id}
                  className={`w-full py-6 text-lg font-bold ${
                    plan.popular
                      ? "bg-gradient-to-r from-blue-700 to-blue-900 hover:shadow-xl"
                      : "bg-slate-900 hover:bg-slate-800"
                  }`}
                >
                  {loading && selectedPlan === plan.id
                    ? "Loading..."
                    : "Select Plan"}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="bg-white rounded-2xl p-12 shadow-lg">
          <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center">
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Can I change plans later?
              </h3>
              <p className="text-slate-600">
                Yes! You can upgrade or downgrade your plan at any time. Changes
                take effect immediately.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                What happens after the trial?
              </h3>
              <p className="text-slate-600">
                After 14 days, you'll be prompted to enter payment information.
                No automatic charges.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Can I cancel anytime?
              </h3>
              <p className="text-slate-600">
                Absolutely. Cancel anytime with no questions asked. Your data
                remains accessible for 30 days.
              </p>
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Do you offer refunds?
              </h3>
              <p className="text-slate-600">
                Yes, we offer a 30-day money-back guarantee for all paid plans.
              </p>
            </div>
          </div>
        </div>

        {/* Trust Badges */}
        <div className="mt-12 text-center">
          <p className="text-slate-500 mb-4">Trusted by 15,000+ legal professionals</p>
          <div className="flex justify-center items-center gap-8 text-slate-400">
            <span className="text-sm">🔒 Bank-level Security</span>
            <span className="text-sm">✓ GDPR Compliant</span>
            <span className="text-sm">⚡ 99.9% Uptime</span>
            <span className="text-sm">💳 Secure Payments</span>
          </div>
        </div>
      </div>
    </div>
  );
}

