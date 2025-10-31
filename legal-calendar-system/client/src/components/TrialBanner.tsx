import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Clock, CreditCard } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";

export function TrialBanner() {
  const [, navigate] = useLocation();
  const { data: status } = trpc.subscriptionStatus.getStatus.useQuery();

  if (!status || status.status !== "trial") {
    return null;
  }

  const daysRemaining = status.daysRemaining;

  // Show warning when 7 days or less remaining
  if (daysRemaining > 7) {
    return null;
  }

  const isUrgent = daysRemaining <= 3;

  return (
    <Alert
      className={`mb-6 ${
        isUrgent
          ? "bg-red-50 border-red-200"
          : "bg-yellow-50 border-yellow-200"
      }`}
    >
      <Clock className={`h-5 w-5 ${isUrgent ? "text-red-600" : "text-yellow-600"}`} />
      <AlertDescription className="flex items-center justify-between">
        <div>
          <p className={`font-semibold ${isUrgent ? "text-red-900" : "text-yellow-900"}`}>
            {daysRemaining === 0
              ? "Your trial expires today!"
              : `Your trial expires in ${daysRemaining} ${daysRemaining === 1 ? "day" : "days"}`}
          </p>
          <p className={`text-sm ${isUrgent ? "text-red-700" : "text-yellow-700"}`}>
            Add a payment method to continue using Advocate Box after your trial ends.
          </p>
        </div>
        <Button
          onClick={() => navigate("/upgrade")}
          className={`ml-4 ${
            isUrgent
              ? "bg-red-600 hover:bg-red-700"
              : "bg-yellow-600 hover:bg-yellow-700"
          }`}
        >
          <CreditCard className="h-4 w-4 mr-2" />
          Add Payment Method
        </Button>
      </AlertDescription>
    </Alert>
  );
}

