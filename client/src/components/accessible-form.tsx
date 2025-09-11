import { forwardRef, InputHTMLAttributes, SelectHTMLAttributes, ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { ScreenReaderOnly } from './accessibility-provider';

interface AccessibleInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  description?: string;
  required?: boolean;
  hideLabel?: boolean;
}

export const AccessibleInput = forwardRef<HTMLInputElement, AccessibleInputProps>(
  ({ 
    label, 
    error, 
    description, 
    required = false, 
    hideLabel = false,
    id,
    className,
    ...props 
  }, ref) => {
    const inputId = id || `input-${label.toLowerCase().replace(/\s+/g, '-')}`;
    const errorId = error ? `${inputId}-error` : undefined;
    const descriptionId = description ? `${inputId}-description` : undefined;
    
    const ariaDescribedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined;

    return (
      <div className="space-y-2">
        <Label 
          htmlFor={inputId}
          className={cn(
            hideLabel && 'sr-only',
            'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
          )}
        >
          {label}
          {required && (
            <span className="text-destructive ml-1" aria-label="required field">*</span>
          )}
        </Label>
        
        {description && (
          <p 
            id={descriptionId}
            className="text-sm text-muted-foreground"
          >
            {description}
          </p>
        )}
        
        <Input
          ref={ref}
          id={inputId}
          aria-labelledby={inputId}
          aria-describedby={ariaDescribedBy}
          aria-invalid={error ? 'true' : 'false'}
          aria-required={required}
          className={cn(
            error && 'border-destructive focus-visible:ring-destructive',
            'focus-visible:ring-2 focus-visible:ring-offset-2',
            className
          )}
          {...props}
        />
        
        {error && (
          <div 
            id={errorId}
            role="alert"
            aria-live="polite"
            className="text-sm text-destructive"
          >
            <ScreenReaderOnly>Error: </ScreenReaderOnly>
            {error}
          </div>
        )}
      </div>
    );
  }
);

AccessibleInput.displayName = 'AccessibleInput';

interface AccessibleSelectProps {
  label: string;
  error?: string;
  description?: string;
  required?: boolean;
  hideLabel?: boolean;
  children: ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  id?: string;
}

export function AccessibleSelect({
  label,
  error,
  description,
  required = false,
  hideLabel = false,
  children,
  value,
  onValueChange,
  placeholder,
  id,
}: AccessibleSelectProps) {
  const selectId = id || `select-${label.toLowerCase().replace(/\s+/g, '-')}`;
  const errorId = error ? `${selectId}-error` : undefined;
  const descriptionId = description ? `${selectId}-description` : undefined;
  
  const ariaDescribedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-2">
      <Label 
        htmlFor={selectId}
        className={cn(
          hideLabel && 'sr-only',
          'text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
        )}
      >
        {label}
        {required && (
          <span className="text-destructive ml-1" aria-label="required field">*</span>
        )}
      </Label>
      
      {description && (
        <p 
          id={descriptionId}
          className="text-sm text-muted-foreground"
        >
          {description}
        </p>
      )}
      
      <Select 
        value={value} 
        onValueChange={onValueChange}
      >
        <SelectTrigger 
          id={selectId}
          aria-labelledby={selectId}
          aria-describedby={ariaDescribedBy}
          aria-invalid={error ? 'true' : 'false'}
          aria-required={required}
          className={cn(
            error && 'border-destructive focus-visible:ring-destructive',
            'focus-visible:ring-2 focus-visible:ring-offset-2'
          )}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {children}
        </SelectContent>
      </Select>
      
      {error && (
        <div 
          id={errorId}
          role="alert"
          aria-live="polite"
          className="text-sm text-destructive"
        >
          <ScreenReaderOnly>Error: </ScreenReaderOnly>
          {error}
        </div>
      )}
    </div>
  );
}