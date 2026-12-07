export default function Stat({
  icon,
  label,
  value,
  mono,
  tone,
  themeConfig,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
  tone?: string;
  themeConfig?: string;
}) {
  return (
    <div
      className={`rounded-lg border border-border bg-surface-1 p-3 ${themeConfig ?? ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="truncate text-xs font-medium text-muted-foreground">
          {label}
        </div>
        {icon ? (
          <div className="flex shrink-0 items-center" aria-hidden="true">
            {icon}
          </div>
        ) : null}
      </div>
      <div
        className={`mt-1 truncate text-base font-semibold tabular-nums ${mono ? 'font-mono' : ''} ${tone ?? 'text-foreground'}`}
      >
        {value}
      </div>
    </div>
  );
}
