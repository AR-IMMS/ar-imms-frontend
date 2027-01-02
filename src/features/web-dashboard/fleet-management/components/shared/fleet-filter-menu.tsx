'use client';

import { useEffect, type RefObject } from 'react';
import { ChevronDown, X } from 'lucide-react';

export function useFilterMenuDismiss(
  containerRef: RefObject<HTMLDivElement | null>,
  isOpen: boolean,
  onDismiss: () => void
) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleMouseDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onDismiss();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, isOpen, onDismiss]);
}

export interface FleetFilterOption<T extends string> {
  value: T;
  label: string;
}

export interface FleetActiveFilterChip {
  key: string;
  label: string;
  mono?: boolean;
  onClear: () => void;
}

interface FleetFilterSelectMenuProps<T extends string> {
  label: string;
  allLabel: string;
  value: T | 'ALL';
  options: ReadonlyArray<FleetFilterOption<T>>;
  align?: 'left' | 'right';
  isOpen: boolean;
  onToggleOpen: () => void;
  onSelect: (_next: T | 'ALL') => void;
}

function getButtonClass(isActive: boolean): string {
  return `inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
    isActive
      ? 'border-primary/40 bg-primary/10 text-primary'
      : 'border-border bg-surface-1 text-muted-foreground hover:border-primary/40 hover:bg-surface-2 hover:text-foreground'
  }`;
}

export function FleetFilterSelectMenu<T extends string>({
  label,
  allLabel,
  value,
  options,
  align = 'left',
  isOpen,
  onToggleOpen,
  onSelect,
}: FleetFilterSelectMenuProps<T>) {
  const isActive = value !== 'ALL';
  const activeOption = options.find((opt) => opt.value === value);
  const displayValue = activeOption ? activeOption.label : 'All';

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Filter by ${label.toLowerCase()}`}
        onClick={onToggleOpen}
        className={getButtonClass(isActive)}
      >
        <span className="text-muted-foreground">{label}:</span>
        <span className={isActive ? 'text-primary' : 'text-foreground'}>
          {displayValue}
        </span>
        <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
      </button>

      {isOpen ? (
        <div
          role="listbox"
          aria-label={`${label} options`}
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} top-full z-20 mt-1.5 min-w-44 overflow-hidden rounded-lg border border-border bg-popover shadow-md`}
        >
          <button
            type="button"
            onClick={() => onSelect('ALL')}
            className={`flex w-full cursor-pointer items-center justify-between border-b border-border px-3 py-2 text-left text-xs transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
              value === 'ALL'
                ? 'font-semibold text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <span>{allLabel}</span>
          </button>
          <div className="custom-scrollbar max-h-56 overflow-y-auto py-1">
            {options.map((option) => {
              const isSelected = value === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => onSelect(option.value)}
                  className={`flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                    isSelected
                      ? 'bg-primary/10 font-semibold text-primary'
                      : 'text-popover-foreground hover:bg-surface-2'
                  }`}
                >
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

interface FleetFilterTextMenuProps {
  label: string;
  value: string;
  placeholder: string;
  inputLabel: string;
  align?: 'left' | 'right';
  isOpen: boolean;
  onToggleOpen: () => void;
  onChange: (_next: string) => void;
  onClose: () => void;
}

export function FleetFilterTextMenu({
  label,
  value,
  placeholder,
  inputLabel,
  align = 'left',
  isOpen,
  onToggleOpen,
  onChange,
  onClose,
}: FleetFilterTextMenuProps) {
  const trimmed = value.trim();
  const isActive = trimmed.length > 0;
  const preview =
    trimmed.length > 12 ? `${trimmed.slice(0, 10)}…` : trimmed || 'All';

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Filter by ${label.toLowerCase()}`}
        onClick={onToggleOpen}
        className={getButtonClass(isActive)}
      >
        <span className="text-muted-foreground">{label}:</span>
        <span
          className={`font-mono ${isActive ? 'text-primary' : 'text-foreground'}`}
        >
          {preview}
        </span>
        <ChevronDown className="size-3.5 shrink-0" aria-hidden="true" />
      </button>

      {isOpen ? (
        <div
          className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} top-full z-20 mt-1.5 w-64 space-y-2 rounded-lg border border-border bg-popover p-3 shadow-md`}
        >
          <div className="text-xs font-semibold text-foreground">
            {inputLabel}
          </div>
          <input
            type="text"
            autoFocus
            aria-label={inputLabel}
            placeholder={placeholder}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                onClose();
              }
            }}
            className="h-8 w-full rounded-md border border-border bg-surface-2 px-2.5 font-mono text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      ) : null}
    </div>
  );
}

export function FleetFilterChipsBar({
  chips,
}: {
  chips: FleetActiveFilterChip[];
}) {
  if (chips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onClear}
          className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-primary/35 bg-primary/10 px-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            chip.mono ? 'font-mono' : ''
          }`}
        >
          <span>{chip.label}</span>
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}
