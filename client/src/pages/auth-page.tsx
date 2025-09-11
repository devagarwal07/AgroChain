import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { AccessibleButton } from "@/components/accessible-button";
import { AccessibleInput, AccessibleSelect } from "@/components/accessible-form";
import { useAccessibility, ScreenReaderOnly } from "@/components/accessibility-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { SelectItem } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema } from "@shared/schema";
import { z } from "zod";
import { Redirect } from "wouter";
import { Sprout, Shield, Truck, BarChart3 } from "lucide-react";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = insertUserSchema.extend({
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const { announceToScreenReader, focusFirstError } = useAccessibility();
  const [activeTab, setActiveTab] = useState("login");

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      password: "",
      confirmPassword: "",
      role: "farmer",
      email: "",
      farmName: "",
      location: "",
    },
  });

  const onLogin = (data: LoginForm) => {
    console.log('Login form submitted:', data);
    announceToScreenReader('Attempting to sign in...', 'polite');
    loginMutation.mutate(data, {
      onSuccess: () => {
        announceToScreenReader('Successfully signed in. Redirecting to dashboard.', 'polite');
      },
      onError: (error: any) => {
        announceToScreenReader(`Sign in failed: ${error?.message || 'Please check your credentials and try again.'}`, 'assertive');
        focusFirstError();
      }
    });
  };

  const onRegister = (data: RegisterForm) => {
    const { confirmPassword, ...registerData } = data;
    announceToScreenReader('Creating your account...', 'polite');
    registerMutation.mutate(registerData, {
      onSuccess: () => {
        announceToScreenReader('Account created successfully. You are now signed in.', 'polite');
      },
      onError: (error: any) => {
        announceToScreenReader(`Account creation failed: ${error?.message || 'Please check your information and try again.'}`, 'assertive');
        focusFirstError();
      }
    });
  };

  // Redirect if already logged in
  if (user) {
    return <Redirect to="/" />;
  }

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
                role="tab"
                aria-selected={activeTab === "login"}
                aria-controls="login-panel"
              >
                Sign In
              </TabsTrigger>
              <TabsTrigger 
                value="register" 
                data-testid="tab-register"
                role="tab"
                aria-selected={activeTab === "register"}
                aria-controls="register-panel"
              >
                Register
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login" id="login-panel" role="tabpanel" aria-labelledby="tab-login">
              <Card>
                <CardHeader>
                  <CardTitle>Welcome Back</CardTitle>
                  <CardDescription>
                    Sign in to your account to continue
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={loginForm.handleSubmit(onLogin)} className="space-y-4" noValidate aria-label="Sign in to your account">
                    <AccessibleInput
                      label="Username"
                      placeholder="Enter your username"
                      required
                      error={loginForm.formState.errors.username?.message}
                      data-testid="input-login-username"
                      {...loginForm.register("username")}
                    />

                    <AccessibleInput
                      label="Password"
                      type="password"
                      placeholder="Enter your password"
                      required
                      error={loginForm.formState.errors.password?.message}
                      data-testid="input-login-password"
                      {...loginForm.register("password")}
                    />

                    <AccessibleButton
                      type="button"
                      className="w-full"
                      loading={loginMutation.isPending}
                      loadingText="Signing in..."
                      data-testid="button-login-submit"
                      onClick={() => loginForm.handleSubmit(onLogin)()}
                      ariaLabel="Sign in to your account"
                    >
                      Sign In
                    </AccessibleButton>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="register">
              <Card>
                <CardHeader>
                  <CardTitle>Create Account</CardTitle>
                  <CardDescription>
                    Join the AgroChain platform today
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                    <AccessibleInput
                      label="Username"
                      placeholder="Choose a username"
                      required
                      error={registerForm.formState.errors.username?.message}
                      data-testid="input-register-username"
                      {...registerForm.register("username")}
                    />

                    <AccessibleInput
                      label="Email"
                      type="email"
                      placeholder="your@email.com"
                      required
                      error={registerForm.formState.errors.email?.message}
                      data-testid="input-register-email"
                      {...registerForm.register("email")}
                    />

                    <AccessibleSelect
                      label="Role"
                      value={registerForm.watch("role") || "farmer"}
                      onValueChange={(value) => registerForm.setValue("role", value)}
                      required
                      error={registerForm.formState.errors.role?.message}
                      id="register-role"
                    >
                      <SelectItem value="farmer">Farmer</SelectItem>
                      <SelectItem value="buyer">Buyer</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </AccessibleSelect>

                    {registerForm.watch("role") === "farmer" && (
                      <>
                        <AccessibleInput
                          label="Farm Name"
                          placeholder="Your farm name"
                          error={registerForm.formState.errors.farmName?.message}
                          data-testid="input-register-farmname"
                          {...registerForm.register("farmName")}
                        />

                        <AccessibleInput
                          label="Location"
                          placeholder="City, State"
                          error={registerForm.formState.errors.location?.message}
                          data-testid="input-register-location"
                          {...registerForm.register("location")}
                        />
                      </>
                    )}

                    <AccessibleInput
                      label="Password"
                      type="password"
                      placeholder="Create a password"
                      required
                      error={registerForm.formState.errors.password?.message}
                      data-testid="input-register-password"
                      {...registerForm.register("password")}
                    />

                    <AccessibleInput
                      label="Confirm Password"
                      type="password"
                      placeholder="Confirm your password"
                      required
                      error={registerForm.formState.errors.confirmPassword?.message}
                      data-testid="input-register-confirm-password"
                      {...registerForm.register("confirmPassword")}
                    />

                    <AccessibleButton
                      type="button"
                      className="w-full"
                      loading={registerMutation.isPending}
                      loadingText="Creating account..."
                      data-testid="button-register-submit"
                      onClick={() => registerForm.handleSubmit(onRegister)()}
                      ariaLabel="Create your account"
                    >
                      Create Account
                    </AccessibleButton>
                  </form>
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
                <div className="w-10 h-10 bg-chart-1/10 rounded-lg flex items-center justify-center">
                  <BarChart3 className="h-6 w-6 text-chart-1" />
                </div>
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
