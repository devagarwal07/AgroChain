import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useAccessibility } from "@/components/accessibility-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignIn, SignUp } from '@clerk/clerk-react';
import { Redirect } from "wouter";
import { Sprout, Shield, Truck } from "lucide-react";

// Legacy schema removed; Clerk handles validation

export default function AuthPage() {
  const { user } = useAuth();
  useAccessibility();
  const [activeTab, setActiveTab] = useState("login");
  // Form logic removed; Clerk widgets below

  // Redirect if already logged in
  if (user) {
    return <Redirect to="/" />;
  }

  const clerkAvailable = typeof window !== 'undefined' && (window as any).Clerk;

  return (
    <div className="min-h-screen flex bg-background">
      {/* Left side - Forms */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <div 
                className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center"
                role="img"
                aria-label="AgroChain logo"
              >
                <Sprout className="h-6 w-6 text-primary-foreground" aria-hidden="true" />
              </div>
              <h1 className="text-3xl font-bold text-foreground">AgroChain</h1>
            </div>
            <p className="text-muted-foreground">
              Farm-to-Consumer Traceability Platform
            </p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList 
              className="grid w-full grid-cols-2"
              role="tablist"
              aria-label="Authentication options"
            >
              <TabsTrigger 
                value="login" 
                data-testid="tab-login"
                id="tab-login"
              >
                Sign In
              </TabsTrigger>
              <TabsTrigger 
                value="register" 
                data-testid="tab-register"
                id="tab-register"
              >
                Register
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <Card>
                <CardHeader>
                  <CardTitle>Welcome Back</CardTitle>
                  <CardDescription>Sign in to your account to continue</CardDescription>
                </CardHeader>
                <CardContent>
                  {clerkAvailable ? (
                    <SignIn routing="hash" signUpUrl="#register" />
                  ) : (
                    <div className="text-sm text-muted-foreground">Authentication temporarily unavailable (Clerk not initialized).</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="register">
              <Card>
                <CardHeader>
                  <CardTitle>Create Account</CardTitle>
                  <CardDescription>Join the AgroChain platform today</CardDescription>
                </CardHeader>
                <CardContent>
                  {clerkAvailable ? (
                    <SignUp routing="hash" signInUrl="#login" />
                  ) : (
                    <div className="text-sm text-muted-foreground">Registration unavailable. Missing Clerk publishable key.</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Right side - Hero */}
      <div className="flex-1 relative bg-gradient-to-br from-accent/30 via-background to-muted/30">
        <div className="absolute inset-0 bg-cover bg-center opacity-20" 
             style={{backgroundImage: "url('https://images.unsplash.com/photo-1500651230702-0e2d8a49d4ad?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&h=1080')"}}></div>
        
        <div className="relative h-full flex flex-col justify-center p-12">
          <div className="max-w-lg">
            <h2 className="text-4xl font-bold mb-6 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Revolutionizing Agriculture with Blockchain
            </h2>
            <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
              Complete transparency from farm to table. Track every step, verify quality, 
              and connect directly with farmers through our decentralized platform.
            </p>

            <div className="space-y-6">
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Blockchain Security</h3>
                  <p className="text-sm text-muted-foreground">Immutable records ensure data integrity</p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
                  <Truck className="h-6 w-6 text-secondary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Real-time Tracking</h3>
                  <p className="text-sm text-muted-foreground">GPS monitoring throughout the supply chain</p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-chart-1/10 rounded-lg flex items-center justify-center" aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-foreground">AI Analytics</h3>
                  <p className="text-sm text-muted-foreground">Smart insights for better farming decisions</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
