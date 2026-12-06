'use client';

import type { IamCreatedUser } from '@/types/iam';

type AccountSetupQueuedViewProps = {
  user: IamCreatedUser;
  onDone: () => void;
};

export default function AccountSetupQueuedView({
  user,
  onDone,
}: AccountSetupQueuedViewProps) {
  return (
    <div className="flex flex-col gap-5 p-6">
      <section
        className="space-y-3 rounded-md border border-neon-green/30 bg-neon-green/5 p-4"
        aria-label="Account setup email queued"
        role="status"
      >
        <div className="label-mono text-[10px] text-neon-green">
          Account created
        </div>
        <p className="text-sm text-foreground">
          An account setup email has been queued for:
        </p>
        <p className="break-all font-mono text-sm text-cyan-ice">
          {user.email}
        </p>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          The email may take time to arrive. This confirms it was queued, not
          delivered. The user will set their password using the link in the
          email.
        </p>
      </section>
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
