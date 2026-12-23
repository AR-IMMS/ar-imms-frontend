import { expect, test } from '@playwright/test';
import {
  createInitialIncidentMockState,
  installIncidentMocks,
  READONLY_TECH_PERMISSIONS,
  signInWithMock,
} from './helpers/incidents-mocks';

test('Incidents full E2E lifecycle: Queue -> War Room -> AI SRE -> Blast Radius -> Alerts -> Graph -> Maintenance -> Resolve/Close', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  const state = createInitialIncidentMockState();
  await installIncidentMocks(page, state);
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInWithMock(page);

  await page.goto('/incidents');
  await expect(page.getByRole('heading', { name: 'Incident Queue' })).toBeVisible();
  await expect(page.getByText('Live SSE')).toBeVisible();
  await expect(
    page.getByText('edge-worker OOMKill & p99 latency spike on srv-win-01')
  ).toBeVisible();

  await page.getByRole('button', { name: /Candidates/i }).click();
  await expect(page.getByText('inc_01J9M0K2A1')).toBeVisible();

  await page.getByText('edge-worker OOMKill & p99 latency spike on srv-win-01').click();
  await expect(
    page.getByRole('dialog', { name: 'Incident quick triage drawer' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Confirm & Dispatch AI SRE' }).click();
  await page
    .getByLabel('Operator note (optional)')
    .fill('Confirmed OOM burst on Rack A1');
  await page
    .getByRole('dialog', { name: 'Confirm Incident Candidate' })
    .getByRole('button', { name: 'Confirm & Dispatch AI SRE' })
    .click();

  await page.getByRole('link', { name: 'Open War Room' }).click();
  await page.waitForURL('**/incidents/inc_01J9M0K2A1');

  await expect(page.getByText('READ-ONLY PROVENANCE')).toBeVisible();
  await expect(page.getByText('Degraded', { exact: true })).toBeVisible();
  await expect(page.getByText('Executive Summary')).toBeVisible();
  await expect(page.getByText('RAG Retrieval Abstained')).toBeVisible();
  await expect(page.getByText('Signal Timeline')).toBeVisible();
  await expect(page.getByText('Edge Worker OOM Recovery Playbook')).toBeVisible();
  await expect(page.getByText('AI SRE Investigation Runs')).toBeVisible();
  await expect(page.getByText(/Staleness > 90s is NOT Healthy/i)).toBeVisible();
  await expect(page.getByText('pdu:pdu-a1 · power_draw_watts')).toBeVisible();
  await expect(page.getByText('89%')).toBeVisible();
  await expect(page.getByText('heartbeat')).toHaveCount(0);

  await page.getByRole('button', { name: 'Submit Feedback' }).click();
  const feedbackModal = page.getByRole('dialog', {
    name: 'Submit AI SRE Feedback',
  });
  await expect(feedbackModal).toBeVisible();
  await feedbackModal.getByRole('checkbox').check();
  await feedbackModal.getByRole('button', { name: 'Submit Feedback' }).click();
  await expect(feedbackModal).toHaveCount(0);

  // Dismiss any overlapping top-right toast before clicking header action buttons.
  const dismissToasts = async () => {
    const closeBtns = page.locator('[data-sonner-toast] [data-close-button]');
    while ((await closeBtns.count()) > 0) {
      await closeBtns.first().click({ force: true }).catch(() => {});
      break;
    }
    const toastItem = page.locator('[data-sonner-toast]').first();
    if (await toastItem.isVisible().catch(() => false)) {
      await toastItem.waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
    }
  };

  await dismissToasts();
  await page.getByRole('button', { name: 'Override Severity' }).click();
  await page.getByLabel('New Effective Severity *').selectOption('CRITICAL');
  await page
    .getByLabel('Audit justification *')
    .fill('Customer checkout edge worker impacted.');
  await page.getByRole('button', { name: 'Apply Severity Override' }).click();
  await expect(page.getByText('OVR').first()).toBeVisible();

  await page.getByRole('button', { name: 'Prepare Ticket Draft' }).click();
  await page.getByRole('button', { name: 'Create Ticket Draft' }).click();
  await expect(page.getByText('Reviewed Draft Created')).toBeVisible();
  await expect(
    page.getByRole('dialog').getByText('draft_01J9M0Z888')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Keep in War Room' }).click();

  await page
    .getByRole('button', { name: 'workload:srv-win-01:edge-worker' })
    .first()
    .click();
  await expect(page.getByRole('img', { name: /Asset dependency/i })).toBeVisible();
  await page.getByRole('button', { name: '1', exact: true }).click();
  await page.getByRole('button', { name: '3', exact: true }).click();

  await page.goto('/incidents/alerts');
  await expect(page.getByRole('heading', { name: 'Normalized Alerts' })).toBeVisible();
  await page.getByRole('button', { name: 'Unresolved Asset Links Only' }).click();
  await expect(page.getByText('external_pdu_temp_spike')).toBeVisible();
  await page.getByText('external_pdu_temp_spike').click();
  await expect(page.getByText('fp_unres_7721aa')).toBeVisible();

  await page.goto('/incidents/graph');
  await expect(
    page.getByRole('heading', { name: 'Asset Dependency Graph' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Declare Relation' }).click();
  await page.getByLabel('Source Asset Ref *').fill('asset:srv-win-01');
  await page.getByLabel('Target Asset Ref *').fill('rack:rack-a1');
  await page
    .getByRole('dialog', { name: 'Declare Asset Graph Relation' })
    .getByRole('button', { name: 'Declare Relation' })
    .click();
  await expect(page.getByText('Relation depends_on declared')).toBeVisible();
  await page.getByRole('tab', { name: /Nodes \(/i }).click();
  await expect(page.getByText('srv-win-01.lab.local')).toBeVisible();
  await page.getByRole('tab', { name: /Edges \(/i }).click();
  const deleteBtn = page.getByRole('button', { name: /Delete relation rel_pdu_01/i });
  await deleteBtn.click();
  await expect(page.getByRole('button', { name: 'Confirm Delete' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();

  await page.goto('/maintenance');
  await expect(
    page.getByRole('heading', { name: 'Maintenance Activities' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Create Activity' }).click();
  await page.getByLabel('Flow 04 Ticket ID *').fill('1042');
  await page.getByLabel('Linked Incident ID (optional)').fill('inc_01J9M0K2A1');
  await page.getByLabel('Activity Title *').fill('Restart edge-worker & raise limit');
  await page.getByLabel('Affected Asset IDs (optional)').fill('asset:srv-win-01');
  await page.getByRole('button', { name: 'Create Activity (PLANNED)' }).click();

  await page.getByRole('button', { name: 'Start Activity' }).click();
  await page.getByRole('button', { name: 'Record' }).first().click();
  const patchStepPromise = page.waitForRequest(
    (req) =>
      req.method() === 'PATCH' &&
      /\/api\/v1\/maintenance-activities\/[^/]+\/steps\/[^/]+$/.test(
        new URL(req.url()).pathname
      )
  );
  await page.getByRole('button', { name: 'Save Step' }).click();
  await patchStepPromise;
  await page.getByRole('button', { name: 'Complete Activity' }).click();
  await expect(page.getByText(/BR-08 \/ BR-11/i)).toBeVisible();
  await page
    .getByLabel('Outcome Note (optional)')
    .fill('Raised memory limit to 2Gi and restarted edge-worker.');
  await page
    .getByRole('dialog', { name: 'Complete Maintenance Activity' })
    .getByRole('button', { name: 'Complete Activity' })
    .click();

  await page.goto('/incidents/inc_01J9M0K2A1');
  await expect(page.getByText('Recovery Observed').first()).toBeVisible();
  await page.getByRole('button', { name: 'Resolve Incident' }).click();
  await page.getByLabel('Resolution summary *').fill('Verified telemetry fresh and alerts clear.');
  await page.getByRole('button', { name: 'Mark Resolved' }).click();
  await page.getByRole('button', { name: 'Close Incident' }).click();
  await page
    .getByRole('dialog', { name: 'Close Incident & Archive' })
    .getByRole('button', { name: 'Close Incident' })
    .click();
  await expect(page.getByText('Closed').first()).toBeVisible();

  await page.goto('/tickets/1042');
  await expect(page.getByRole('link', { name: 'inc_01J9M0J8B4' })).toBeVisible();
  await expect(
    page.getByText('Incident and Maintenance linking are currently unavailable.')
  ).toHaveCount(0);

  const darkOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );
  expect(darkOverflow).toBe(false);
  expect(pageErrors).toEqual([]);
});

test('Incidents RBAC & 503 resilience: read-only Technician hides manage mutations and retries cleanly', async ({
  page,
}) => {
  const state = createInitialIncidentMockState();
  state.role = 'TECHNICIAN';
  state.permissions = [...READONLY_TECH_PERMISSIONS];
  state.injectIncidentsError = 503;

  await installIncidentMocks(page, state);
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInWithMock(page);

  await page.goto('/incidents');
  await expect(
    page.getByText('Incident workflow service temporarily unavailable')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Retry' }).click();

  await expect(
    page.getByText('edge-worker OOMKill & p99 latency spike on srv-win-01')
  ).toBeVisible();
  await page.getByRole('link', { name: 'Open War Room' }).first().waitFor({ state: 'detached' }).catch(() => {});

  await page.goto('/incidents/inc_01J9M0K2A1');
  await expect(page.getByText('READ-ONLY PROVENANCE')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Confirm & Start AI SRE' })
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Override Severity' })
  ).toHaveCount(0);

  await page.goto('/maintenance?activityId=maint_01J9M0P5X1');
  await expect(
    page.getByRole('dialog', { name: 'Maintenance activity execution drawer' })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Abort Activity' })
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Complete Activity' })
  ).toBeVisible();
});

test('Incidents alignment: FAILED investigation_run shows failure_code and Maintenance 404 shows ISSUE-B3-05 pending notice', async ({
  page,
}) => {
  const state = createInitialIncidentMockState();
  state.injectMaintenanceError = 404;
  await installIncidentMocks(page, state);
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInWithMock(page);

  await page.goto('/incidents/inc_01J9M0J8B4');
  await expect(page.getByText('AI SRE Investigation Failed')).toBeVisible();
  await expect(
    page.getByText('failure_code: UPSTREAM_TIMEOUT').first()
  ).toBeVisible();
  await page.getByRole('button', { name: 'Retry AI Investigation' }).click();
  await expect(page.getByText('Requested').first()).toBeVisible();

  await page.goto('/maintenance');
  await expect(
    page.getByText('Maintenance Activities API Pending Backend (ISSUE-B3-05)')
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Create Activity' })
  ).toBeDisabled();
});
