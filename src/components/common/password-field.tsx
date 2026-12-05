'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

type PasswordFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'className' | 'id' | 'type'
> & {
  id: string;
  label: string;
  className?: string;
  containerClassName?: string;
  labelClassName?: string;
};

export function PasswordField({
  id,
  label,
  className,
  containerClassName = 'space-y-2',
  labelClassName = 'block text-sm font-medium text-foreground',
  ...inputProps
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className={containerClassName}>
      <label htmlFor={id} className={labelClassName}>
        {label}
      </label>
      <div className="relative">
        <input
          {...inputProps}
          id={id}
          type={isVisible ? 'text' : 'password'}
          className={`password-field-input ${
            className ??
            'h-11 w-full rounded-lg border border-border bg-background/60 px-3.5 pr-11 text-sm outline-none transition focus:border-cyan/50 focus:ring-1 focus:ring-cyan/20'
          }`}
        />
        <button
          type="button"
          aria-label={`${isVisible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-pressed={isVisible}
          aria-controls={id}
          onClick={() => setIsVisible((visible) => !visible)}
          className="absolute inset-y-0 right-3 inline-flex items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:text-cyan"
        >
          {isVisible ? (
            <EyeOff aria-hidden="true" className="size-4" />
          ) : (
            <Eye aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>
    </div>
  );
}
