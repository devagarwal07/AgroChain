import { forwardRef, HTMLAttributes, ReactNode } from 'react';
import { Link } from 'wouter';
import { AccessibleButton } from './accessible-button';
import { cn } from '@/lib/utils';

interface AccessibleNavigationProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  ariaLabel: string;
  className?: string;
}

export const AccessibleNavigation = forwardRef<HTMLElement, AccessibleNavigationProps>(
  ({ children, ariaLabel, className, ...props }, ref) => {
    return (
      <nav
        ref={ref}
        role="navigation"
        aria-label={ariaLabel}
        className={cn('focus-within:outline-none', className)}
        {...props}
      >
        {children}
      </nav>
    );
  }
);

AccessibleNavigation.displayName = 'AccessibleNavigation';

interface AccessibleNavLinkProps {
  href: string;
  children: ReactNode;
  isActive?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function AccessibleNavLink({ 
  href, 
  children, 
  isActive = false, 
  ariaLabel,
  className 
}: AccessibleNavLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors',
        'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        'hover:bg-accent hover:text-accent-foreground',
        isActive && 'bg-accent text-accent-foreground',
        className
      )}
      aria-label={ariaLabel}
      aria-current={isActive ? 'page' : undefined}
    >
      {children}
    </Link>
  );
}

interface AccessibleMenuButtonProps {
  isOpen: boolean;
  onClick: () => void;
  children: ReactNode;
  ariaLabel: string;
  ariaControls?: string;
  className?: string;
}

export function AccessibleMenuButton({
  isOpen,
  onClick,
  children,
  ariaLabel,
  ariaControls,
  className
}: AccessibleMenuButtonProps) {
  return (
    <AccessibleButton
      variant="outline"
      size="sm"
      onClick={onClick}
      ariaLabel={ariaLabel}
      ariaExpanded={isOpen}
      ariaControls={ariaControls}
      className={cn(
        'md:hidden',
        className
      )}
    >
      {children}
    </AccessibleButton>
  );
}

interface AccessibleBreadcrumbProps {
  items: Array<{
    label: string;
    href?: string;
    isCurrentPage?: boolean;
  }>;
  className?: string;
}

export function AccessibleBreadcrumb({ items, className }: AccessibleBreadcrumbProps) {
  return (
    <nav
      role="navigation"
      aria-label="Breadcrumb navigation"
      className={cn('flex items-center space-x-2 text-sm', className)}
    >
      <ol className="flex items-center space-x-2" role="list">
        {items.map((item, index) => (
          <li key={index} className="flex items-center">
            {index > 0 && (
              <span 
                className="mx-2 text-muted-foreground" 
                aria-hidden="true"
              >
                /
              </span>
            )}
            
            {item.href && !item.isCurrentPage ? (
              <Link
                href={item.href}
                className="text-primary hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded"
                aria-current={item.isCurrentPage ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={cn(
                  item.isCurrentPage 
                    ? 'text-foreground font-medium' 
                    : 'text-muted-foreground'
                )}
                aria-current={item.isCurrentPage ? 'page' : undefined}
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// Progress indicator with accessibility features
interface AccessibleProgressProps {
  value: number;
  max?: number;
  label: string;
  className?: string;
}

export function AccessibleProgress({ 
  value, 
  max = 100, 
  label, 
  className 
}: AccessibleProgressProps) {
  const percentage = Math.round((value / max) * 100);
  
  return (
    <div className={cn('w-full', className)}>
      <div className="flex justify-between text-sm mb-1">
        <span id="progress-label">{label}</span>
        <span aria-hidden="true">{percentage}%</span>
      </div>
      <div
        role="progressbar"
        aria-labelledby="progress-label"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuetext={`${percentage}% complete`}
        className="w-full bg-secondary rounded-full h-2"
      >
        <div
          className="bg-primary h-2 rounded-full transition-all duration-300 ease-in-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}