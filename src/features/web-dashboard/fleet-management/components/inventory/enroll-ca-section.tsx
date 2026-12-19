'use client';

import { ChevronDown, Download, ShieldCheck } from 'lucide-react';
import { FLEET_BOOTSTRAP_ENDPOINTS } from '@/lib/react-query/api-endpoint';

export function EnrollCaSection() {
  return (
    <details className="group rounded-lg border border-border bg-background text-xs">
      <summary className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 font-medium text-foreground select-none hover:bg-surface-1">
        <span className="flex items-center gap-2">
          <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
          Bootstrap CA Certificates
        </span>
        <ChevronDown
          className="size-3.5 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="space-y-2 border-t border-border px-3.5 py-3 text-muted-foreground">
        <p className="leading-relaxed">
          Optional manual download when provisioning hosts behind custom TLS
          inspection or air-gapped relays.
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={FLEET_BOOTSTRAP_ENDPOINTS.CA_FLEET}
            download="fleet.crt"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 font-mono text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2"
          >
            <Download className="size-3.5 text-primary" aria-hidden="true" />
            fleet.crt
          </a>
          <a
            href={FLEET_BOOTSTRAP_ENDPOINTS.CA_INGRESS}
            download="ingress.crt"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface-1 px-2.5 font-mono text-xs text-foreground transition-colors hover:border-primary/50 hover:bg-surface-2"
          >
            <Download className="size-3.5 text-primary" aria-hidden="true" />
            ingress.crt
          </a>
        </div>
      </div>
    </details>
  );
}
