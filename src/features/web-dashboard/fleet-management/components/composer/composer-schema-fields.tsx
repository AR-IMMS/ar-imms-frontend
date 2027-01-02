'use client';

import type { FleetJsonSchema } from '@/types/fleet-config';
import { FLEET_SECRET_ENV_HINT } from '../../lib/fleet-composer-constants';
import {
  asRecord,
  asStringList,
  asStringRecord,
  isRecord,
  setKey,
  type ConfigRecord,
} from '../../lib/fleet-composer-values';
import {
  extractEnvFallbackDefault,
  isEnvReference,
  isSensitiveFieldKey,
} from '../../lib/fleet-composer-secrets';
import {
  JsonField,
  KeyValueField,
  ToggleGridField,
} from './composer-field-collections';
import {
  BooleanField,
  NumberField,
  SelectField,
  StringListField,
  TextField,
} from './composer-field-primitives';
import { ObjectArrayField } from './composer-object-array-field';

function isBareObjectSchema(schema: FleetJsonSchema): boolean {
  return (
    schema.type === 'object' &&
    !schema.properties &&
    schema.additionalProperties === undefined
  );
}

interface SchemaFieldsProps {
  schema: FleetJsonSchema;
  value: ConfigRecord;
  lockedKeys?: ReadonlySet<string>;
  onChange: (_next: ConfigRecord) => void;
}

export function SchemaFields({
  schema,
  value,
  lockedKeys,
  onChange,
}: SchemaFieldsProps) {
  const properties = Object.entries(schema.properties ?? {});
  const required = new Set(schema.required ?? []);

  if (properties.length === 0) {
    return (
      <p className="font-mono text-xs text-muted-foreground">
        This component has no configurable properties.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {properties.map(([name, child]) =>
        lockedKeys?.has(name) ? (
          <div
            key={name}
            className="space-y-1 rounded-md border border-border bg-surface-1 px-2.5 py-2"
          >
            <div className="flex items-center justify-between gap-2 font-mono text-xs">
              <span className="font-medium text-muted-foreground">{name}</span>
              <span className="rounded border border-border bg-background px-1.5 py-0.5 text-muted-foreground">
                Managed · Locked
              </span>
            </div>
            <div className="break-all font-mono text-xs text-foreground">
              {typeof value[name] === 'string'
                ? value[name]
                : JSON.stringify(value[name] ?? {})}
            </div>
          </div>
        ) : (
          <SchemaField
            key={name}
            name={name}
            schema={child}
            required={required.has(name)}
            value={value[name]}
            onChange={(next) => onChange(setKey(value, name, next))}
          />
        )
      )}
    </div>
  );
}

interface SchemaFieldProps {
  name: string;
  schema: FleetJsonSchema;
  required: boolean;
  value: unknown;
  onChange: (_next: unknown) => void;
}

function SchemaField({
  name,
  schema,
  required,
  value,
  onChange,
}: SchemaFieldProps) {
  const base = { label: name, required };

  if (schema.enum) {
    return (
      <SelectField
        {...base}
        value={typeof value === 'string' ? value : ''}
        options={schema.enum.map(String)}
        onChange={onChange}
      />
    );
  }

  switch (schema.type) {
    case 'string': {
      const text = typeof value === 'string' ? value : '';
      const sensitive = isSensitiveFieldKey(name);
      const fallback = text ? extractEnvFallbackDefault(text) : null;
      return (
        <TextField
          {...base}
          value={text}
          placeholder={sensitive ? FLEET_SECRET_ENV_HINT : undefined}
          hint={
            sensitive ? `Use ${FLEET_SECRET_ENV_HINT} for secrets.` : undefined
          }
          warning={
            fallback
              ? `SecretGuard rejects "\${env:${fallback.varName}:-...}" fallback defaults — use "\${env:${fallback.varName}}".`
              : sensitive && text && !isEnvReference(text)
                ? `Literal secret will be rejected — use ${FLEET_SECRET_ENV_HINT}.`
                : undefined
          }
          onChange={(next) => onChange(next === '' ? undefined : next)}
        />
      );
    }
    case 'integer':
    case 'number':
      return (
        <NumberField
          {...base}
          value={typeof value === 'number' ? value : undefined}
          min={schema.minimum}
          max={schema.maximum}
          onChange={onChange}
        />
      );
    case 'boolean':
      return (
        <BooleanField
          label={name}
          value={value === true}
          onChange={(next) => onChange(next ? true : undefined)}
        />
      );
    case 'array':
      return schema.items?.type === 'object' ? (
        <ObjectArrayField
          {...base}
          value={Array.isArray(value) ? value.filter(isRecord) : []}
          onChange={onChange}
          renderItemFields={(item, onItemChange) =>
            Object.keys(schema.items?.properties ?? {}).length > 0 ? (
              <SchemaFields
                schema={schema.items!}
                value={item}
                onChange={onItemChange}
              />
            ) : (
              <JsonField
                label="item"
                required={false}
                value={item}
                onChange={(next) => onItemChange(isRecord(next) ? next : item)}
              />
            )
          }
        />
      ) : (
        <StringListField
          {...base}
          value={asStringList(value)}
          onChange={onChange}
        />
      );
    case 'object':
      return (
        <ObjectField
          {...base}
          name={name}
          schema={schema}
          value={value}
          onChange={onChange}
        />
      );
    default:
      return <JsonField {...base} value={value} onChange={onChange} />;
  }
}

function ObjectField({
  name,
  label,
  required,
  schema,
  value,
  onChange,
}: SchemaFieldProps & { label: string }) {
  const children = Object.entries(schema.properties ?? {});
  const record = asRecord(value);
  const emptyToUndefined = (next: ConfigRecord) =>
    onChange(Object.keys(next).length > 0 ? next : undefined);

  if (children.length > 0 && children.every(([, c]) => isBareObjectSchema(c))) {
    return (
      <ToggleGridField
        label={label}
        keys={children.map(([key]) => key)}
        value={record}
        onChange={onChange}
      />
    );
  }

  if (children.length > 0) {
    return (
      <fieldset className="space-y-3 rounded-md border border-border bg-background p-3">
        <legend className="px-1 font-mono text-xs font-semibold text-foreground">
          {name}
          {required ? <span className="text-critical"> *</span> : null}
        </legend>
        <SchemaFields
          schema={schema}
          value={record}
          onChange={emptyToUndefined}
        />
      </fieldset>
    );
  }

  if (typeof schema.additionalProperties === 'object') {
    return (
      <KeyValueField
        label={label}
        required={required}
        value={asStringRecord(value)}
        onChange={onChange}
      />
    );
  }

  return (
    <JsonField
      label={label}
      required={required}
      value={value}
      onChange={onChange}
    />
  );
}
