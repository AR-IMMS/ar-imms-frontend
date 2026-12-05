'use client';

type TemporaryPasswordViewProps = {
  password: string;
  onDone: () => void;
};

export default function TemporaryPasswordView({
  password,
  onDone,
}: TemporaryPasswordViewProps) {
  return (
    <div className="flex flex-col gap-4 p-6">
      <div
        className="rounded-md border border-amber/40 bg-amber/5 p-4"
        aria-label="One-time temporary password"
      >
        <div className="label-mono text-[10px] text-amber">
          Temporary password — show once
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Securely share this password with the user. It is not stored and will
          be cleared when this window closes.
        </p>
        <input
          aria-label="Temporary password"
          readOnly
          value={password}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-3 w-full select-all rounded border border-border bg-background px-3 py-2 font-mono text-sm text-foreground"
        />
      </div>
      <button
        type="button"
        onClick={onDone}
        className="ml-auto rounded-md bg-cyan px-4 py-2 text-xs font-semibold text-primary-foreground"
      >
        Done
      </button>
    </div>
  );
}
