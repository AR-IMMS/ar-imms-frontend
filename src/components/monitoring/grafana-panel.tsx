import { connection } from 'next/server';

import {
  buildGrafanaPanelUrl,
  type GrafanaPanelOptions,
} from '@/lib/grafana';

interface GrafanaPanelProps extends GrafanaPanelOptions {
  title?: string;
  height?: number;
  width?: number | string;
  className?: string;
}

/** Generic server component that renders an embedded Grafana solo panel iframe at request time. */
export async function GrafanaPanel({
  title = 'Grafana Panel',
  height = 250,
  width = '100%',
  className,
  ...options
}: GrafanaPanelProps) {
  await connection();

  const src = buildGrafanaPanelUrl(options);

  return (
    <iframe
      src={src}
      title={title}
      width={width}
      height={height}
      loading="lazy"
      className={className}
      style={{
        border: 0,
        borderRadius: 8,
        display: 'block',
      }}
    />
  );
}
