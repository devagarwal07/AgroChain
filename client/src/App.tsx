import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { ThemeProvider } from "@/components/theme-provider";
import { PortalSelector } from "@/components/portal-selector";
import { ProtectedRoute } from "@/lib/protected-route";
import { useState } from "react";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth-page";
import ConsumerPortal from "@/pages/consumer-portal";
import OpsConsole from "@/pages/ops-console";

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
        <Switch>
          <ProtectedRoute path="/" component={() => <ConsumerPortal />} />
          <Route path="/auth" component={AuthPage} />
          <Route component={NotFound} />
        </Switch>
      </div>

      <div className={`portal-transition ${currentPortal === "ops" ? "active" : "hidden"}`}>
        <Switch>
          <ProtectedRoute path="/" component={() => <OpsConsole />} />
          <Route path="/auth" component={AuthPage} />
          <Route component={NotFound} />
        </Switch>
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
