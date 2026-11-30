'use client';

interface FormErrors {
  display_name?: string;
  username?: string;
  email?: string;
}

interface IdentityFieldsProps {
  displayName: string;
  username: string;
  email: string;
  errors: FormErrors;
  isPending: boolean;
  onDisplayNameChange: (_value: string) => void;
  onUsernameChange: (_value: string) => void;
  onEmailChange: (_value: string) => void;
}

export default function IdentityFields({
  displayName,
  username,
  email,
  errors,
  isPending,
  onDisplayNameChange,
  onUsernameChange,
  onEmailChange,
}: IdentityFieldsProps) {
  return (
    <div className="space-y-4">
      <h3 className="title-display text-[10px] tracking-wider text-cyan-ice">
        Account Details
      </h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="new-user-username"
            className="label-mono text-[9px] text-muted-foreground"
          >
            Username <span className="text-[#ff4d6d]">*</span>
          </label>
          <input
            id="new-user-username"
            type="text"
            required
            minLength={3}
            maxLength={64}
            disabled={isPending}
            value={username}
            onChange={(event) => onUsernameChange(event.target.value)}
            autoComplete="off"
            className={`h-9 w-full rounded-md border bg-background px-3 font-mono text-xs text-foreground outline-none transition-all ${
              errors.username
                ? 'border-critical'
                : 'border-border focus:border-cyan/50 focus:ring-1 focus:ring-cyan/20'
            }`}
          />
          {errors.username ? (
            <span className="text-[10px] text-[#ff4d6d]">
              {errors.username}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="new-user-email"
            className="label-mono text-[9px] text-muted-foreground"
          >
            Email Address <span className="text-[#ff4d6d]">*</span>
          </label>
          <input
            id="new-user-email"
            type="email"
            required
            maxLength={254}
            disabled={isPending}
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            autoComplete="off"
            className={`h-9 w-full rounded-md border bg-background px-3 font-mono text-xs text-foreground outline-none transition-all ${
              errors.email
                ? 'border-critical'
                : 'border-border focus:border-cyan/50 focus:ring-1 focus:ring-cyan/20'
            }`}
          />
          {errors.email ? (
            <span className="text-[10px] text-[#ff4d6d]">{errors.email}</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="new-user-display-name"
          className="label-mono text-[9px] text-muted-foreground"
        >
          Display Name (Optional)
        </label>
        <input
          id="new-user-display-name"
          type="text"
          minLength={1}
          maxLength={128}
          disabled={isPending}
          value={displayName}
          onChange={(event) => onDisplayNameChange(event.target.value)}
          className={`h-9 w-full rounded-md border bg-background px-3 font-mono text-xs text-foreground outline-none transition-all ${
            errors.display_name
              ? 'border-critical'
              : 'border-border focus:border-cyan/50 focus:ring-1 focus:ring-cyan/20'
          }`}
        />
        {errors.display_name ? (
          <span className="text-[10px] text-[#ff4d6d]">
            {errors.display_name}
          </span>
        ) : null}
      </div>
    </div>
  );
}
