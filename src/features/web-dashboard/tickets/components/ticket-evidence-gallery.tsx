'use client';

import { useEffect, useRef, useState } from 'react';
import { useInfiniteQuery, useMutation } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import {
  Download,
  FileText,
  ImageIcon,
  Plus,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '@/hooks/auth/use-auth';
import { useTicketOperation } from '@/hooks/tickets/use-ticket-mutations';
import {
  ticketService,
  type TicketEvidenceItem,
} from '@/services/tickets/ticket-service';
import { ticketError } from '@/services/tickets/ticket-operation';
import TicketConfirmDialog from './ticket-confirm-dialog';
import {
  fieldClass,
  formatDateTime,
  primaryButton,
  secondaryButton,
} from '../lib/ticket-ui';

const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
const maxBytes = 8 * 1024 * 1024;

function useObjectUrl(blob: Blob | undefined) {
  const [value, setValue] = useState<{ blob: Blob; url: string } | null>(null);
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const timer = window.setTimeout(() => setValue({ blob, url }), 0);
    return () => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
    };
  }, [blob]);
  return value?.blob === blob ? value?.url : undefined;
}

function EvidenceImage({
  ticketId,
  item,
}: {
  ticketId: number;
  item: TicketEvidenceItem;
}) {
  const { user } = useAuth();
  const image = useQuery({
    queryKey: ['tickets', 'evidence-image', user?.user_id, ticketId, item.id],
    queryFn: () => ticketService.readEvidence(ticketId, item.id, 'inline'),
    staleTime: 30_000,
    gcTime: 60_000,
    retry: false,
  });
  const url = useObjectUrl(image.data);
  return (
    <div className="relative h-[65vh] min-w-0 overflow-hidden rounded-lg bg-surface-2">
      {url && !image.isError ? (
        <Image
          alt={item.file_name}
          src={url}
          fill
          sizes="640px"
          unoptimized
          className="object-contain"
        />
      ) : (
        <span className="grid h-full place-items-center p-3 text-xs text-muted-foreground">
          {image.isError ? 'Preview unavailable' : 'Loading preview...'}
        </span>
      )}
    </div>
  );
}

function EvidenceCard({
  ticketId,
  item,
  onPreview,
}: {
  ticketId: number;
  item: TicketEvidenceItem;
  onPreview: () => void;
}) {
  const download = useMutation({
    retry: false,
    mutationFn: async () => {
      const blob = await ticketService.readEvidence(
        ticketId,
        item.id,
        'attachment'
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = item.file_name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  });
  const isImage = item.mime_type.startsWith('image/');

  return (
    <li className="flex min-w-0 items-center gap-2.5 rounded-md border border-border bg-surface-2 px-3 py-2 transition-colors hover:border-border/80">
      <div
        className={`grid size-8 shrink-0 place-items-center rounded border border-border bg-surface-1 ${
          isImage ? 'text-entity-node' : 'text-critical'
        }`}
      >
        {isImage ? (
          <ImageIcon className="size-4" aria-hidden="true" />
        ) : (
          <FileText className="size-4" aria-hidden="true" />
        )}
      </div>

      <button
        type="button"
        onClick={isImage ? onPreview : () => download.mutate()}
        title={item.file_name}
        className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <p className="truncate font-mono text-xs font-medium text-foreground">
          {item.file_name}
        </p>
        <p
          className="text-xs text-muted-foreground tabular-nums"
          title={formatDateTime(item.created_at)}
        >
          {Math.ceil(item.file_size / 1024)} KB
        </p>
      </button>

      <button
        type="button"
        disabled={download.isPending}
        aria-label={'Download ' + item.file_name}
        title="Download"
        onClick={() => download.mutate()}
        className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        <Download className="size-3.5" aria-hidden="true" />
      </button>
    </li>
  );
}

export default function TicketEvidenceGallery({
  ticketId,
  writable,
}: {
  ticketId: number;
  writable: boolean;
}) {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [progress, setProgress] = useState(0);
  const [preview, setPreview] = useState<TicketEvidenceItem | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const uploadGrant = useRef<{
    file: File;
    grant: string;
    expires_at: string;
  } | null>(null);
  const operation = useTicketOperation('evidence', ticketId);
  const query = useInfiniteQuery({
    queryKey: ['tickets', 'evidence', user?.user_id, ticketId],
    queryFn: ({ pageParam }) => ticketService.evidence(ticketId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    retry: false,
  });
  const enabled = query.data?.pages[0]?.upload_available === true && writable;
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const showUploadBox = (enabled && uploadOpen) || Boolean(operation.pending);

  function select(next: File | undefined) {
    if (!next) return;
    setFeedback('');
    if (
      !allowed.includes(next.type) ||
      next.size <= 0 ||
      next.size > maxBytes
    ) {
      setError('Choose a PNG, JPEG, WebP or PDF file up to 8 MB.');
      return;
    }
    setError('');
    setProgress(0);
    setFile(next);
  }

  function done() {
    setFile(null);
    uploadGrant.current = null;
    setUploadOpen(false);
    setFeedback('Evidence saved.');
  }

  const send = useMutation({
    retry: false,
    mutationFn: async () => {
      if (!file) throw new Error('Choose a file first.');
      if (
        !uploadGrant.current ||
        uploadGrant.current.file !== file ||
        Date.parse(uploadGrant.current.expires_at) <= Date.now()
      ) {
        uploadGrant.current = {
          file,
          ...(await ticketService.prepareEvidence(ticketId, file, file.type)),
        };
      }
      const grant = uploadGrant.current.grant;
      await ticketService.writeEvidence(ticketId, grant, file, setProgress);
      setProgress(1);
      await operation.submit({ grant });
    },
    onSuccess: done,
  });

  const busy = send.isPending || operation.isPending;

  return (
    <section className="space-y-3" aria-label="Evidence and Attachments">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">
            Evidence &amp; Attachments
          </h2>
          <span className="inline-flex items-center rounded-full bg-surface-2 px-1.5 py-0.5 font-mono text-xs tabular-nums leading-none text-muted-foreground">
            {items.length}
          </span>
        </div>
        {enabled ? (
          <button
            type="button"
            onClick={() => setUploadOpen((prev) => !prev)}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-border bg-surface-1 px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {uploadOpen ? (
              <>
                <X className="size-3.5" aria-hidden="true" />
                <span>Cancel</span>
              </>
            ) : (
              <>
                <Plus className="size-3.5" aria-hidden="true" />
                <span>Upload</span>
              </>
            )}
          </button>
        ) : null}
      </div>

      {query.isPending ? (
        <p role="status" className="text-xs text-muted-foreground">
          Loading attachments...
        </p>
      ) : query.isError ? (
        <p role="alert" className="text-xs text-critical">
          {ticketError(query.error)}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => void query.refetch()}
          >
            Retry
          </button>
        </p>
      ) : items.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <EvidenceCard
              key={item.id}
              ticketId={ticketId}
              item={item}
              onPreview={() => setPreview(item)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">No attachments yet.</p>
      )}

      {query.hasNextPage ? (
        <button
          type="button"
          className={secondaryButton}
          disabled={query.isFetching}
          onClick={() => void query.fetchNextPage()}
        >
          Load more attachments
        </button>
      ) : null}

      {feedback ? (
        <p role="status" className="text-xs text-neon-green">
          {feedback}
        </p>
      ) : null}

      {showUploadBox ? (
        <div
          className="space-y-3 rounded-lg border border-dashed border-primary/35 bg-surface-1 p-4"
          onDragOver={(event) => {
            event.preventDefault();
          }}
          onDrop={(event) => {
            event.preventDefault();
            if (!busy && !operation.pending) {
              select(event.dataTransfer.files[0]);
            }
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <UploadCloud className="size-4 text-primary" aria-hidden="true" />
            <span>Drop Evidence here or choose a file</span>
          </div>
          <label className="block">
            <span className="sr-only">Choose Evidence file</span>
            <input
              className={fieldClass}
              type="file"
              accept={allowed.join(',')}
              disabled={busy || Boolean(operation.pending)}
              onChange={(event) => {
                select(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </label>
          <p className="text-xs text-muted-foreground">
            PNG, JPEG, WebP or PDF, up to 8 MB.
          </p>
          {busy ? (
            <progress
              className="w-full accent-primary"
              max={1}
              value={progress}
              aria-label="Evidence upload progress"
            />
          ) : null}
          {operation.pending ? (
            <div className="space-y-2">
              <p role="status" className="text-xs text-amber">
                The Evidence outcome is unresolved. Retry the saved
                finalization.
              </p>
              <button
                type="button"
                className={primaryButton}
                disabled={busy}
                onClick={() =>
                  void operation
                    .retryPending()
                    .then(done)
                    .catch(() => {})
                }
              >
                Retry same Evidence request
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={primaryButton}
              disabled={!file || busy}
              onClick={() => {
                setError('');
                send.mutate();
              }}
            >
              {busy ? 'Uploading Evidence...' : 'Upload Evidence'}
            </button>
          )}
          {error || operation.error || send.error ? (
            <p role="alert" className="text-xs text-critical">
              {error || ticketError(operation.error ?? send.error)}
            </p>
          ) : null}
        </div>
      ) : null}

      {preview ? (
        <TicketConfirmDialog
          title={preview.file_name}
          pending={false}
          onClose={() => setPreview(null)}
          wide
        >
          <div className="p-4">
            <EvidenceImage ticketId={ticketId} item={preview} />
          </div>
        </TicketConfirmDialog>
      ) : null}
    </section>
  );
}
