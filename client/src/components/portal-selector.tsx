import { Button } from "@/components/ui/button";
import { SignedIn, SignedOut, SignInButton, SignUpButton, UserButton } from "@clerk/clerk-react";
import { useTheme } from "./theme-provider";
import { Moon, Sun, CircleDot, Bell } from "lucide-react";

type Portal = "consumer" | "ops";

interface PortalSelectorProps {
  currentPortal: Portal;
  onPortalChange: (portal: Portal) => void;
  disableClerk?: boolean;
}

export function PortalSelector({ currentPortal, onPortalChange, disableClerk = false }: PortalSelectorProps) {
  const { theme, cycleTheme } = useTheme();

  const getThemeIcon = () => {
    switch (theme) {
      case "light":
        return <Moon className="h-4 w-4" />;
      case "minimal":
        return <Sun className="h-4 w-4" />;
      case "dark":
        return <CircleDot className="h-4 w-4" />;
      default:
        return <Moon className="h-4 w-4" />;
    }
  };

  return (
    <div className="fixed top-4 right-4 z-50 flex items-center gap-2 flex-wrap" data-testid="portal-selector">
      <Button
        variant={currentPortal === "consumer" ? "default" : "outline"}
        size="sm"
        onClick={() => onPortalChange("consumer")}
        data-testid="button-consumer-portal"
        className="whitespace-nowrap"
      >
        Consumer Portal
      </Button>
      <Button
        variant={currentPortal === "ops" ? "secondary" : "outline"}
        size="sm"
        onClick={() => onPortalChange("ops")}
        data-testid="button-ops-portal"
        className="whitespace-nowrap"
      >
        Ops Console
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={cycleTheme}
        data-testid="button-theme-toggle"
        className="shrink-0"
      >
        {getThemeIcon()}
      </Button>
      <Button
        variant="outline"
        size="sm"
        data-testid="button-notifications"
        className="shrink-0"
      >
        <Bell className="h-4 w-4" />
      </Button>
      {!disableClerk && (
        <>
          <SignedOut>
            <SignInButton mode="modal">
              <Button variant="outline" size="sm" className="whitespace-nowrap">Sign In</Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button variant="default" size="sm" className="whitespace-nowrap">Sign Up</Button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <UserButton 
              afterSignOutUrl="/" 
              appearance={{
                elements: {
                  avatarBox: "w-8 h-8",
                  userButtonPopoverCard: "bg-background border border-border",
                  userButtonPopoverActionButton: "text-foreground hover:bg-accent"
                }
              }}
            />
          </SignedIn>
        </>
      )}
    </div>
  );
}
