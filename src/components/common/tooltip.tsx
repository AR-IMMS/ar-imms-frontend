export function Tooltip({
  children,
  content,
  enabled,
}: {
  children: React.ReactNode;
  content: string;
  enabled: boolean;
}) {
  if (!enabled) return <>{children}</>;
  return (
    <div className="group relative flex w-full items-center justify-center">
      {children}
      <div
        role="tooltip"
        className="pointer-events-none absolute left-full z-50 ml-2.5 flex translate-x-1 items-center opacity-0 transition-[opacity,transform] duration-150 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100"
      >
        <div
          aria-hidden="true"
          className="h-0 w-0 border-y-[5px] border-r-[5px] border-y-transparent border-r-border"
        />
        <div className="whitespace-nowrap rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-md">
          {content}
        </div>
      </div>
    </div>
  );
}
