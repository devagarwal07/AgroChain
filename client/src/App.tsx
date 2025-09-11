import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ThemeProvider } from "@/components/theme-provider";
import { PortalSelector } from "@/components/portal-selector";
import { ProtectedRoute } from "@/lib/protected-route";
import { useState, Suspense, lazy } from "react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { ErrorBoundary } from "@/components/error-boundary";

// Code-split page components for optimal performance
const NotFound = lazy(() => import("@/pages/not-found"));
const AuthPage = lazy(() => import("@/pages/auth-page"));
const ConsumerPortal = lazy(() => import("@/pages/consumer-portal"));
const OpsConsole = lazy(() => import("@/pages/ops-console"));

type Portal = "consumer" | "ops";

function Router() {
  const [currentPortal, setCurrentPortal] = useState<Portal>("consumer");

  const handlePortalChange = (portal: Portal) => {
    setCurrentPortal(portal);
  };

  return (
    <div className="relative">
      <PortalSelector 
        currentPortal={currentPortal} 
        onPortalChange={handlePortalChange} 
      />
      
      <div className={`portal-transition ${currentPortal === "consumer" ? "active" : "hidden"}`}>
        <ErrorBoundary>
          <Suspense fallback={<LoadingSpinner text="Loading Consumer Portal..." />}>
            <Switch>
              <ProtectedRoute path="/" component={() => <ConsumerPortal />} />
              <Route path="/auth" component={AuthPage} />
              <Route component={NotFound} />
            </Switch>
          </Suspense>
        </ErrorBoundary>
      </div>

      <div className={`portal-transition ${currentPortal === "ops" ? "active" : "hidden"}`}>
        <ErrorBoundary>
          <Suspense fallback={<LoadingSpinner text="Loading Operations Console..." />}>
            <Switch>
              <ProtectedRoute path="/" component={() => <OpsConsole />} />
              <Route path="/auth" component={AuthPage} />
              <Route component={NotFound} />
            </Switch>
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
