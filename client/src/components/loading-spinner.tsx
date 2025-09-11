import React from 'react';
import { Loader2 } from "lucide-react";
import { cn } from '@/lib/utils';

interface LoadingSpinnerProps {
  className?: string;
  text?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function LoadingSpinner({ 
  className, 
  text = "Loading...", 
  size = 'md' 
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6', 
    lg: 'h-8 w-8'
  };

  // Set aria-busy on main content when loading
  React.useEffect(() => {
    const mainContent = document.getElementById('main-content');
    if (mainContent) {
      mainContent.setAttribute('aria-busy', 'true');
    }
    
    return () => {
      if (mainContent) {
        mainContent.removeAttribute('aria-busy');
      }
    };
  }, []);

  return (
    <div 
      className={cn('flex flex-col items-center justify-center min-h-[400px]', className)}
      role="status"
      aria-live="polite"
      aria-label={text}
    >
      <Loader2 
        className={cn('animate-spin text-primary mb-4', sizeClasses[size])}
        aria-hidden="true"
      />
      <p className="text-muted-foreground text-sm">
        {text}
      </p>
    </div>
  );
}