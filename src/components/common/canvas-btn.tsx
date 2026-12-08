export function CanvasBtn({
  onClick,
  I,
  label,
}: {
  onClick: () => void;
  I: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="flex size-8 touch-manipulation items-center justify-center rounded-md border border-transparent bg-surface-1 text-foreground transition-colors hover:border-border hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
    >
      <I className="size-4" aria-hidden="true" />
    </button>
  );
}
