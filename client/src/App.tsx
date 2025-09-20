import { Switch, Route } from "wouter";
// Clerk components available globally where needed; unused ones removed to satisfy lint
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ThemeProvider } from "@/components/theme-provider";
import { AccessibilityProvider } from "@/components/accessibility-provider";
import { SkipNavigation } from "@/components/skip-navigation";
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

function Router({ disableClerk = false }: { disableClerk?: boolean }) {
  const [currentPortal, setCurrentPortal] = useState<Portal>("consumer");

  const handlePortalChange = (portal: Portal) => {
    // Set aria-busy on main content during portal transitions
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      mainContent.setAttribute('aria-busy', 'true');
    }
    
    setCurrentPortal(portal);
    
    // Remove aria-busy after transition
    setTimeout(() => {
      const newMainContent = document.getElementById('main-content');
      if (newMainContent) {
        newMainContent.removeAttribute('aria-busy');
      }
    }, 100);
  };

  return (
    <div className="relative">
      <PortalSelector 
        currentPortal={currentPortal} 
        onPortalChange={handlePortalChange}
        disableClerk={disableClerk}
      />
      
      {currentPortal === "consumer" && (
        <main 
          className="portal-transition active"
          aria-label="Consumer Portal"
          id="main-content"
          tabIndex={-1}
        >
          <ErrorBoundary>
            <Suspense fallback={<LoadingSpinner text="Loading Consumer Portal..." />}>
              <Switch>
                <ProtectedRoute path="/" component={() => <ConsumerPortal />} />
                <Route path="/auth" component={AuthPage} />
                <Route component={NotFound} />
              </Switch>
            </Suspense>
          </ErrorBoundary>
        </main>
      )}

      {currentPortal === "ops" && (
        <main 
          className="portal-transition active"
          aria-label="Operations Console"
          id="main-content"
          tabIndex={-1}
        >
          <ErrorBoundary>
            <Suspense fallback={<LoadingSpinner text="Loading Operations Console..." />}>
              <Switch>
                <ProtectedRoute path="/" component={() => <OpsConsole />} />
                <Route path="/auth" component={AuthPage} />
                <Route component={NotFound} />
              </Switch>
            </Suspense>
          </ErrorBoundary>
        </main>
      )}
    </div>
  );
}

function App({ disableClerk = false }: { disableClerk?: boolean }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AccessibilityProvider>
          <AuthProvider>
            <TooltipProvider>
              <SkipNavigation />
              <Toaster />
              <Router disableClerk={disableClerk} />
            </TooltipProvider>
          </AuthProvider>
        </AccessibilityProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
