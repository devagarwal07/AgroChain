import { createContext, useContext, useCallback, useEffect, useState, ReactNode } from 'react';

interface AccessibilityContextType {
  announceToScreenReader: (message: string, priority?: 'polite' | 'assertive') => void;
  focusFirstError: () => void;
  skipToContent: () => void;
  toggleHighContrast: () => void;
  highContrastMode: boolean;
  reducedMotion: boolean;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

interface AccessibilityProviderProps {
  children: ReactNode;
}

export function AccessibilityProvider({ children }: AccessibilityProviderProps) {
  const [highContrastMode, setHighContrastMode] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Detect user preferences on mount
  useEffect(() => {
  const _prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches; // renamed to avoid unused var lint
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    
    setReducedMotion(prefersReducedMotion);
    
    // Load high contrast preference from localStorage
    const savedHighContrast = localStorage.getItem('highContrastMode') === 'true';
    setHighContrastMode(savedHighContrast);
    
    if (savedHighContrast) {
      document.documentElement.classList.add('high-contrast');
    }
  }, []);

  // Screen reader announcement function with persistent live region
  const announceToScreenReader = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    const liveRegionId = `aria-live-${priority}`;
    let liveRegion = document.getElementById(liveRegionId);
    
    // Create persistent live region if it doesn't exist
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = liveRegionId;
      liveRegion.setAttribute('aria-live', priority);
      liveRegion.setAttribute('aria-atomic', 'true');
      liveRegion.setAttribute('class', 'sr-only');
      document.body.appendChild(liveRegion);
    }
    
    // Clear existing content and add new message
    liveRegion.textContent = message;
    
    // Clear the message after a longer delay to ensure it's announced
    setTimeout(() => {
      if (liveRegion) {
        liveRegion.textContent = '';
      }
    }, 3000);
  }, []);

  // Focus management for error handling
  const focusFirstError = useCallback(() => {
    const firstError = document.querySelector('[aria-invalid="true"], .error-input, [data-error="true"]') as HTMLElement;
    if (firstError) {
      firstError.focus();
      announceToScreenReader('Please correct the highlighted field', 'assertive');
    }
  }, [announceToScreenReader]);

  // Skip to content functionality - not needed with anchor-based skip links
  const skipToContent = useCallback(() => {
    const mainContent = document.querySelector('#main-content') as HTMLElement;
    if (mainContent) {
      mainContent.focus();
      mainContent.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  // High contrast mode toggle
  const toggleHighContrast = useCallback(() => {
    const newHighContrast = !highContrastMode;
    setHighContrastMode(newHighContrast);
    
    if (newHighContrast) {
      document.documentElement.classList.add('high-contrast');
    } else {
      document.documentElement.classList.remove('high-contrast');
    }
    
    localStorage.setItem('highContrastMode', String(newHighContrast));
    announceToScreenReader(
      `High contrast mode ${newHighContrast ? 'enabled' : 'disabled'}`,
      'polite'
    );
  }, [highContrastMode, announceToScreenReader]);

  const value: AccessibilityContextType = {
    announceToScreenReader,
    focusFirstError,
    skipToContent,
    toggleHighContrast,
    highContrastMode,
    reducedMotion,
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (context === undefined) {
    throw new Error('useAccessibility must be used within an AccessibilityProvider');
  }
  return context;
}

// Screen reader only text component
export function ScreenReaderOnly({ children }: { children: ReactNode }) {
  return (
    <span className="sr-only">
      {children}
    </span>
  );
}

// Live region component for dynamic announcements
export function LiveRegion({ 
  children, 
  priority = 'polite' 
}: { 
  children: ReactNode; 
  priority?: 'polite' | 'assertive' 
}) {
  return (
    <div
      aria-live={priority}
      aria-atomic="true"
      className="sr-only"
    >
      {children}
    </div>
  );
}