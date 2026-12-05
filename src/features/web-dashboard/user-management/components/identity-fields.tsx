'use client';

interface FormErrors {
  display_name?: string;
  username?: string;
  email?: string;
}

interface IdentityFieldsProps {
  idPrefix: string;
  displayName: string;
  username: string;
  email: string;
  errors: FormErrors;
  isPending: boolean;
  onDisplayNameChange: (_value: string) => void;
  onUsernameChange: (_value: string) => void;
  onEmailChange: (_value: string) => void;
  onFieldBlur: (_field: keyof FormErrors) => void;
}

export default function IdentityFields({
  idPrefix,
  displayName,
  username,
  email,
  errors,
  isPending,
  onDisplayNameChange,
  onUsernameChange,
  onEmailChange,
  onFieldBlur,
}: IdentityFieldsProps) {
  const usernameId = `${idPrefix}-username`;
  const emailId = `${idPrefix}-email`;
  const displayNameId = `${idPrefix}-display-name`;

  return (
    <div className="space-y-4">
      <h3 className="title-display text-[10px] tracking-wider text-cyan-ice">
        Account Details
      </h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={usernameId}
            className="label-mono text-[9px] text-muted-foreground"
          >
            Username <span className="text-[#ff4d6d]">*</span>
          </label>
          <input
            id={usernameId}
            type="text"
            required
            minLength={3}
            maxLength={64}
            disabled={isPending}
            value={username}
            onChange={(event) => onUsernameChange(event.target.value)}
            onBlur={() => onFieldBlur('username')}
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
            htmlFor={emailId}
            className="label-mono text-[9px] text-muted-foreground"
          >
            Email Address <span className="text-[#ff4d6d]">*</span>
          </label>
          <input
            id={emailId}
            type="email"
            required
            maxLength={254}
            disabled={isPending}
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            onBlur={() => onFieldBlur('email')}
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
          htmlFor={displayNameId}
          className="label-mono text-[9px] text-muted-foreground"
        >
          Display Name (Optional)
        </label>
        <input
          id={displayNameId}
          type="text"
          minLength={1}
          maxLength={128}
          disabled={isPending}
          value={displayName}
          onChange={(event) => onDisplayNameChange(event.target.value)}
          onBlur={() => onFieldBlur('display_name')}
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
