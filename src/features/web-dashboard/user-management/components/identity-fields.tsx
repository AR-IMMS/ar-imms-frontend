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
      <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
        Account details
      </h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={usernameId}
            className="text-xs font-medium text-muted-foreground"
          >
            Username <span className="text-critical">*</span>
          </label>
          <input
            id={usernameId}
            type="text"
            required
            minLength={3}
            maxLength={64}
            spellCheck={false}
            disabled={isPending}
            value={username}
            onChange={(event) => onUsernameChange(event.target.value)}
            onBlur={() => onFieldBlur('username')}
            autoComplete="off"
            className={`h-10 w-full rounded-md border bg-background px-3 font-mono text-xs text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 ${
              errors.username ? 'border-critical' : 'border-border'
            }`}
          />
          {errors.username ? (
            <span className="text-xs text-critical">{errors.username}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={emailId}
            className="text-xs font-medium text-muted-foreground"
          >
            Email address <span className="text-critical">*</span>
          </label>
          <input
            id={emailId}
            type="email"
            required
            maxLength={254}
            spellCheck={false}
            disabled={isPending}
            value={email}
            onChange={(event) => onEmailChange(event.target.value)}
            onBlur={() => onFieldBlur('email')}
            autoComplete="off"
            className={`h-10 w-full rounded-md border bg-background px-3 font-mono text-xs text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 ${
              errors.email ? 'border-critical' : 'border-border'
            }`}
          />
          {errors.email ? (
            <span className="text-xs text-critical">{errors.email}</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={displayNameId}
          className="text-xs font-medium text-muted-foreground"
        >
          Display name{' '}
          <span className="font-normal text-muted-foreground/80">
            (optional)
          </span>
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
          className={`h-10 w-full rounded-md border bg-background px-3 font-mono text-xs text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 ${
            errors.display_name ? 'border-critical' : 'border-border'
          }`}
        />
        {errors.display_name ? (
          <span className="text-xs text-critical">{errors.display_name}</span>
        ) : null}
      </div>
    </div>
  );
}
