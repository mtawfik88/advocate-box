import { Toaster } from "@/components/ui/sonner";
// Subscription System v2.0 - Build Timestamp: 2025-10-28
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DashboardLayout from "./components/DashboardLayout";
import Home from "./pages/Home";
import LandingPage from "./pages/LandingPage";
import { useAuth } from "./_core/hooks/useAuth";

// Lazy load pages for better performance
import { lazy, Suspense, useEffect } from "react";

const Cases = lazy(() => import("./pages/Cases"));
const CaseDetail = lazy(() => import("./pages/CaseDetail"));
const Clients = lazy(() => import("./pages/Clients"));
const AddClient = lazy(() => import("./pages/AddClient"));
const EditClient = lazy(() => import("./pages/EditClient"));
const ClientDetail = lazy(() => import("./pages/ClientDetail"));
const GeneralWork = lazy(() => import("./pages/GeneralWork"));
const AddGeneralWork = lazy(() => import("./pages/AddGeneralWork"));
const EditGeneralWork = lazy(() => import("./pages/EditGeneralWork"));
const GeneralWorkDetail = lazy(() => import("./pages/GeneralWorkDetail"));
const Calendar = lazy(() => import("./pages/Calendar"));
const Documents = lazy(() => import("./pages/Documents"));
const Reminders = lazy(() => import("@/pages/Reminders"));
const DraftAssistant = lazy(() => import("@/pages/DraftAssistant"));
const Team = lazy(() => import("./pages/Team"));
const Settings = lazy(() => import("./pages/Settings"));
const SelectPlan = lazy(() => import("./pages/SelectPlan"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Upgrade = lazy(() => import("./pages/Upgrade"));
const Subscription = lazy(() => import("./pages/Subscription"));
const Login = lazy(() => import("./pages/Login"));
const LoginDemo = lazy(() => import("./pages/LoginDemo"));
const LoginPreview = lazy(() => import("./pages/LoginPreview"));

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
    </div>
  );
}

function RootRedirect() {
  const [, setLocation] = useLocation();
  
  useEffect(() => {
    setLocation("/app");
  }, [setLocation]);
  
  return <LoadingFallback />;
}

function AuthenticatedRouter() {
  return (
    <DashboardLayout>
      <Suspense fallback={<LoadingFallback />}>
        <Switch>
          <Route path="/" component={RootRedirect} />
          <Route path="/app" component={Home} />
          <Route path="/app/cases" component={Cases} />
          <Route path="/app/cases/:id" component={CaseDetail} />
          <Route path="/app/clients" component={Clients} />
          <Route path="/app/clients/new" component={AddClient} />
          <Route path="/app/clients/:id/edit" component={EditClient} />
          <Route path="/app/clients/:id" component={ClientDetail} />
          <Route path="/app/general-work" component={GeneralWork} />
          <Route path="/app/general-work/add" component={AddGeneralWork} />
          <Route path="/app/general-work/:id/edit" component={EditGeneralWork} />
          <Route path="/app/general-work/:id" component={GeneralWorkDetail} />
          <Route path="/app/calendar" component={Calendar} />
          <Route path="/app/documents" component={Documents} />
          <Route path="/app/reminders" component={Reminders} />
          <Route path="/app/draft-assistant" component={DraftAssistant} />
          <Route path="/app/team" component={Team} />
        <Route path="/app/settings" component={Settings} />
        <Route path="/select-plan" component={SelectPlan} />
        <Route path="/checkout" component={Checkout} />
        <Route path="/upgrade" component={Upgrade} />
        <Route path="/app/login-preview" component={LoginPreview} />
        <Route path="/app/login-demo" component={LoginDemo} />
        <Route path="/app/subscription" component={Subscription} />
        <Route path="/login" component={RootRedirect} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
        </Switch>
      </Suspense>
    </DashboardLayout>
  );
}

function Router() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <LoadingFallback />;
  }

  // Show landing page for non-authenticated users
  if (!isAuthenticated) {
    return (
      <Suspense fallback={<LoadingFallback />}>
        <Switch>
          <Route path="/" component={LandingPage} />
          <Route path="/login" component={Login} />
          <Route path="/select-plan" component={SelectPlan} />
          <Route path="/checkout" component={Checkout} />
          <Route path="/404" component={NotFound} />
          <Route component={LandingPage} />
        </Switch>
      </Suspense>
    );
  }

  // Show authenticated app for logged-in users
  return <AuthenticatedRouter />;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;

