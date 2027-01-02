'use client';

import { Download } from 'lucide-react';
import { FLEET_BOOTSTRAP_ENDPOINTS } from '@/lib/react-query/api-endpoint';

export function EnrollCaSection() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span>CA certs:</span>
      <a
        href={FLEET_BOOTSTRAP_ENDPOINTS.CA_FLEET}
        download="fleet.crt"
        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Download className="size-3 text-primary" aria-hidden="true" />
        <span>fleet.crt</span>
      </a>
      <span aria-hidden="true" className="text-border">
        ·
      </span>
      <a
        href={FLEET_BOOTSTRAP_ENDPOINTS.CA_INGRESS}
        download="ingress.crt"
        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-foreground transition-colors hover:bg-surface-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Download className="size-3 text-primary" aria-hidden="true" />
        <span>ingress.crt</span>
      </a>
    </div>
  );
}
