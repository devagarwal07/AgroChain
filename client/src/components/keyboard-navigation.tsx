import { useEffect, useRef, ReactElement, cloneElement, Children, ReactNode } from 'react';

interface KeyboardNavigationProps {
  children: ReactElement[];
  direction?: 'horizontal' | 'vertical' | 'grid';
  wrap?: boolean;
  autoFocus?: boolean;
  className?: string;
  onKeyDown?: (event: KeyboardEvent, activeIndex: number) => void;
}

export function KeyboardNavigation({
  children,
  direction = 'vertical',
  wrap = true,
  autoFocus = false,
  className,
  onKeyDown,
}: KeyboardNavigationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);
  const childRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Initialize child refs
    childRefs.current = Array.from(container.querySelectorAll('[data-keyboard-nav-item]')) as HTMLElement[];

    if (autoFocus && childRefs.current[0]) {
      childRefs.current[0].focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const activeElement = document.activeElement as HTMLElement;
      const currentIndex = childRefs.current.indexOf(activeElement);
      
      if (currentIndex === -1) return;

      let nextIndex = currentIndex;
      let handled = false;

      switch (event.key) {
        case 'ArrowDown':
          if (direction === 'vertical' || direction === 'grid') {
            nextIndex = currentIndex + 1;
            handled = true;
          }
          break;
        case 'ArrowUp':
          if (direction === 'vertical' || direction === 'grid') {
            nextIndex = currentIndex - 1;
            handled = true;
          }
          break;
        case 'ArrowRight':
          if (direction === 'horizontal' || direction === 'grid') {
            nextIndex = currentIndex + 1;
            handled = true;
          }
          break;
        case 'ArrowLeft':
          if (direction === 'horizontal' || direction === 'grid') {
            nextIndex = currentIndex - 1;
            handled = true;
          }
          break;
        case 'Home':
          nextIndex = 0;
          handled = true;
          break;
        case 'End':
          nextIndex = childRefs.current.length - 1;
          handled = true;
          break;
      }

      if (handled) {
        event.preventDefault();
        
        // Handle wrapping
        if (wrap) {
          if (nextIndex < 0) {
            nextIndex = childRefs.current.length - 1;
          } else if (nextIndex >= childRefs.current.length) {
            nextIndex = 0;
          }
        } else {
          nextIndex = Math.max(0, Math.min(nextIndex, childRefs.current.length - 1));
        }

        activeIndexRef.current = nextIndex;
        
        if (childRefs.current[nextIndex]) {
          childRefs.current[nextIndex]?.focus();
        }

        if (onKeyDown) {
          onKeyDown(event, nextIndex);
        }
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
    };
  }, [direction, wrap, autoFocus, onKeyDown]);

  const enhancedChildren = Children.map(children, (child, index) => {
    if (!child) return child;
    
    return cloneElement(child, {
      'data-keyboard-nav-item': true,
      'data-keyboard-nav-index': index,
      tabIndex: index === 0 ? 0 : -1,
      onFocus: (event: React.FocusEvent) => {
        activeIndexRef.current = index;
        if (child.props.onFocus) {
          child.props.onFocus(event);
        }
      },
    });
  });

  return (
    <div ref={containerRef} className={className} role="group">
      {enhancedChildren}
    </div>
  );
}

// Hook for managing roving tabindex pattern
export function useRovingTabIndex(items: HTMLElement[], activeIndex: number) {
  useEffect(() => {
    items.forEach((item, index) => {
      if (item) {
        item.tabIndex = index === activeIndex ? 0 : -1;
      }
    });
  }, [items, activeIndex]);
}

// Enhanced focus trap component for modals and dialogs
export function FocusTrap({ 
  children, 
  active = true,
  restoreFocus = true 
}: { 
  children: ReactNode; 
  active?: boolean;
  restoreFocus?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lastActiveElementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!active) return;

    const container = containerRef.current;
    if (!container) return;

    // Store the currently focused element
    lastActiveElementRef.current = document.activeElement as HTMLElement;

    // Get all focusable elements
    const getFocusableElements = () => {
      return container.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      ) as NodeListOf<HTMLElement>;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      const focusableElements = getFocusableElements();
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstElement) {
          event.preventDefault();
          lastElement?.focus();
        }
      } else {
        // Tab
        if (document.activeElement === lastElement) {
          event.preventDefault();
          firstElement?.focus();
        }
      }
    };

    // Focus the first focusable element
    const focusableElements = getFocusableElements();
    if (focusableElements.length > 0) {
      focusableElements[0].focus();
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      
      // Restore focus to the previously focused element
      if (restoreFocus && lastActiveElementRef.current) {
        lastActiveElementRef.current.focus();
      }
    };
  }, [active, restoreFocus]);

  return (
    <div ref={containerRef}>
      {children}
    </div>
  );
}