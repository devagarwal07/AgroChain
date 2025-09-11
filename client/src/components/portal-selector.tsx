import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useTheme } from "./theme-provider";
import { Moon, Sun, CircleDot } from "lucide-react";

type Portal = "consumer" | "ops";

interface PortalSelectorProps {
  currentPortal: Portal;
  onPortalChange: (portal: Portal) => void;
}

export function PortalSelector({ currentPortal, onPortalChange }: PortalSelectorProps) {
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
    <div className="fixed top-4 right-4 z-50 flex gap-2" data-testid="portal-selector">
      <Button
        variant={currentPortal === "consumer" ? "default" : "outline"}
        size="sm"
        onClick={() => onPortalChange("consumer")}
        data-testid="button-consumer-portal"
      >
        Consumer Portal
      </Button>
      <Button
        variant={currentPortal === "ops" ? "secondary" : "outline"}
        size="sm"
        onClick={() => onPortalChange("ops")}
        data-testid="button-ops-portal"
      >
        Ops Console
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={cycleTheme}
        data-testid="button-theme-toggle"
      >
        {getThemeIcon()}
      </Button>
    </div>
  );
}
