import { ProtectedRoute } from '@/components/auth/protected-route';

export default function HomePage() {
  return (
    <ProtectedRoute>
      <main className="min-h-[100dvh] bg-[var(--background)] px-4 py-10 text-[var(--foreground)]">
        <div className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-7xl items-center justify-center p-10">
          <div className="max-w-2xl space-y-4 text-center">
            <p className="text-sm leading-7 text-muted-foreground md:text-base">
              Please select a page from the sidebar to get started. If you do
              not see any pages, you may not have the necessary permissions to
              access this dashboard.
            </p>
          </div>
        </div>
      </main>
    </ProtectedRoute>
  );
}
