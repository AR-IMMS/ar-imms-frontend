import { expect, test, type Page } from '@playwright/test';

const ADMIN_IDENTIFIER = process.env.IAM_E2E_ADMIN_IDENTIFIER;
const ADMIN_PASSWORD = process.env.IAM_E2E_ADMIN_PASSWORD;

// Fixed deterministic payload to leverage BE SHA-256 deduplication across repeated runs.
const SMOKE_DESCRIPTION = 'e2e-phase3-smoke';
const SMOKE_YAML = [
  '# e2e-phase3-smoke',
  'receivers:',
  '  host_metrics:',
  '    collection_interval: 30s',
  '    scrapers:',
  '      cpu: {}',
  'processors:',
  '  batch: {}',
  'exporters:',
  '  debug: {}',
  'service:',
  '  pipelines:',
  '    metrics:',
  '      receivers: [host_metrics]',
  '      processors: [batch]',
  '      exporters: [debug]',
].join('\n');

test.beforeEach(() => {
  if (!ADMIN_IDENTIFIER || !ADMIN_PASSWORD) {
    test.skip(
      true,
      'Set IAM_E2E_ADMIN_IDENTIFIER and IAM_E2E_ADMIN_PASSWORD to run live Fleet Phase 3 E2E tests.'
    );
  }
});

test('Phase 3 live BE: Composer template instantiate + dry-run + one-way switch, Raw YAML SecretGuard, Save SHA-256 deduplicated revision & Detail Panel', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  const serverErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 500 && res.url().includes('/api/v1/fleet')) {
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.goto('/fleet/configurations');

  await expect(
    page.getByRole('heading', { name: 'Configuration Library' })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Refresh revisions' })
  ).toHaveCount(0);
  await expect(page.getByLabel('Search revisions')).toBeVisible();
  await expect(
    page.getByRole('columnheader', { name: 'Revision ID' })
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    page.getByRole('columnheader', { name: 'Created By' })
  ).toBeVisible();

  // 1. Live Visual Composer: Catalog + Starter Templates + Graph/Form + Dry-Run + One-Way Switch
  await page
    .getByRole('button', { name: 'Visual Composer', exact: true })
    .click();
  const composerDialog = page.getByRole('dialog', { name: 'Visual Composer' });
  await expect(composerDialog).toBeVisible();
  await expect(composerDialog.getByText('Supervisor managed')).toBeVisible({
    timeout: 20_000,
  });
  await expect(
    composerDialog.getByText('Raw YAML only').first()
  ).toBeVisible();

  await composerDialog
    .getByRole('button', { name: 'Stack Builder' })
    .click();
  const stackDialog = page.getByRole('dialog', { name: 'Stack Builder' });
  await expect(stackDialog).toBeVisible();
  await stackDialog
    .getByLabel(/Select template Host Metrics -> OTLP HTTP/)
    .check();
  await stackDialog
    .getByRole('button', { name: /Instantiate Template|Replace & Load/ })
    .click();

  await expect(
    composerDialog.getByRole('group', { name: 'Pipeline graph' })
  ).toBeVisible({ timeout: 20_000 });
  await composerDialog.getByRole('button', { name: 'Visual Form' }).click();
  await expect(
    composerDialog.getByText('metrics pipeline wiring')
  ).toBeVisible();
  await composerDialog.getByRole('button', { name: 'Edit YAML' }).click();
  const composerYamlEditor = composerDialog.getByLabel(
    'Raw OpenTelemetry Collector YAML'
  );
  await expect(composerYamlEditor).toBeVisible();
  const initialSyncedYaml = await composerYamlEditor.inputValue();
  await composerYamlEditor.fill(
    initialSyncedYaml.replace(/collection_interval:\s*\S+/, 'collection_interval: 45s')
  );
  await page.waitForTimeout(350);
  await composerDialog.getByRole('button', { name: 'Preview' }).click();
  await expect(composerDialog.getByText('45s')).toBeVisible();
  await composerDialog.getByRole('button', { name: 'Pipeline Graph' }).click();

  await composerDialog
    .getByRole('button', { name: 'Validate (Dry Run)' })
    .click();
  await expect(composerDialog.getByText('Dry-run valid')).toBeVisible({
    timeout: 20_000,
  });
  await expect(composerDialog.getByText('receiver/host_metrics')).toBeVisible();

  await composerDialog
    .getByRole('button', { name: 'Switch to Raw YAML' })
    .click();
  await page
    .getByRole('dialog', { name: 'Switch to Raw YAML' })
    .getByRole('button', { name: 'Switch to Raw YAML' })
    .click();

  const rawDialog = page.getByRole('dialog', { name: 'Raw YAML Revision' });
  await expect(rawDialog).toBeVisible();
  await expect(
    rawDialog.getByText(/Switched from Visual Composer/)
  ).toBeVisible();
  await rawDialog.getByRole('button', { name: 'Cancel' }).click();

  // 2. Live Raw YAML: Autocomplete + Syntax check + AST SecretGuard 1-click fix -> Deterministic Validate -> Save immutable Revision
  await page.getByRole('button', { name: 'New from YAML' }).first().click();
  await expect(rawDialog).toBeVisible();
  const yamlInput = rawDialog.getByLabel('Raw OpenTelemetry Collector YAML');
  await yamlInput.click();
  await expect(
    rawDialog.getByLabel('YAML autocomplete and hints')
  ).toBeVisible();
  await expect(rawDialog.getByRole('button', { name: 'receivers' })).toBeVisible();

  await yamlInput.fill('receivers:\n  bad: [unclosed');
  await expect(rawDialog.getByText('YAML syntax errors (1)')).toBeVisible();
  await expect(rawDialog.getByRole('button', { name: 'Validate' })).toBeDisabled();

  await yamlInput.fill(
    'receivers:\n  postgresql:\n    endpoint: localhost:5432\n    password: plain_secret_123'
  );
  await expect(rawDialog.getByText(/Possible literal secrets/)).toBeVisible();
  await expect(
    rawDialog.getByRole('button', { name: 'Save Revision' })
  ).toBeDisabled();
  await rawDialog.getByRole('button', { name: /Use \$\{env:/ }).click();
  await expect(yamlInput).toHaveValue(/\$\{env:/);
  await expect(rawDialog.getByText(/Possible literal secrets/)).toHaveCount(0);

  await rawDialog.getByLabel('Description').fill(SMOKE_DESCRIPTION);
  await yamlInput.fill(SMOKE_YAML);

  await rawDialog.getByRole('button', { name: 'Validate' }).click();
  await expect(rawDialog.getByText('Valid configuration')).toBeVisible({
    timeout: 20_000,
  });
  await expect(rawDialog.getByText('receiver/host_metrics')).toBeVisible();
  await expect(rawDialog.getByText('processor/batch')).toBeVisible();
  await expect(rawDialog.getByText('exporter/debug')).toBeVisible();

  const saveBtn = rawDialog.getByRole('button', { name: 'Save Revision' });
  await expect(saveBtn).toBeEnabled();
  await saveBtn.click();

  // 3. Revision Detail Panel opens automatically after Save -> inspect Identity, Grouped Required Components, Compatibility Modal, inline YAML Re-validate & Clone to Composer
  const detailDrawer = page.getByRole('dialog').last();
  await expect(detailDrawer.getByText('Revision Identity')).toBeVisible({
    timeout: 20_000,
  });
  await expect(
    detailDrawer.getByText('Test Agent Compatibility')
  ).toHaveCount(0);
  await expect(
    detailDrawer.getByText('it-admin', { exact: true }).first()
  ).toBeVisible({ timeout: 20_000 });
  await expect(
    detailDrawer.getByText('RECEIVER', { exact: true })
  ).toBeVisible();
  await expect(
    detailDrawer.getByText('host_metrics', { exact: true })
  ).toBeVisible();

  await detailDrawer
    .getByRole('button', { name: 'Check Compatibility' })
    .click();
  const compatModal = page.getByRole('dialog', {
    name: 'Check Agent Compatibility',
  });
  await expect(compatModal).toBeVisible();
  await expect(compatModal.getByLabel('Search agents by ID')).toBeVisible();
  const firstCheckButton = compatModal
    .getByRole('button', { name: 'Check', exact: true })
    .first();
  if ((await firstCheckButton.count()) > 0) {
    await firstCheckButton.click();
    await expect(
      compatModal.getByText(/Compatible|Incompatible/).first()
    ).toBeVisible({ timeout: 20_000 });
  }
  await compatModal.getByLabel('Close modal').click();

  await detailDrawer.getByRole('tab', { name: 'YAML' }).click();
  await expect(detailDrawer.getByText('# e2e-phase3-smoke')).toBeVisible();
  await detailDrawer
    .getByRole('button', { name: 'Re-validate', exact: true })
    .click();
  const validBadge = detailDrawer.getByText('Valid', { exact: true });
  await expect(validBadge).toBeVisible({ timeout: 20_000 });
  await expect(validBadge.locator('..')).not.toHaveAttribute('title', /.+/);

  await detailDrawer
    .getByRole('button', { name: 'Clone to Visual Composer' })
    .click();
  const clonedComposerDialog = page.getByRole('dialog', {
    name: 'Visual Composer',
  });
  await expect(clonedComposerDialog).toBeVisible({ timeout: 20_000 });
  await expect(
    clonedComposerDialog.getByText(/Cloned from revision/)
  ).toBeVisible();
  await expect(
    clonedComposerDialog.getByRole('group', { name: 'Pipeline graph' })
  ).toBeVisible();
  await clonedComposerDialog.getByLabel('Close modal').click();

  await detailDrawer.getByLabel('Close revision detail panel').click();

  // 4. Reload & verify persistence, Search, Source filter, and row Clone (fetches GET /revisions/:id)
  await page.reload();
  await expect(page.getByText('VALIDATED').first()).toBeVisible({
    timeout: 20_000,
  });

  const searchInput = page.getByLabel('Search revisions');
  await searchInput.fill('fleet-sim-bootstrap');
  if ((await page.getByText(/fleet-sim-bootstrap/).count()) > 0) {
    await page
      .getByRole('button', { name: 'Clone to Visual Composer' })
      .first()
      .click();
    const hybridComposer = page.getByRole('dialog', {
      name: 'Visual Composer',
    });
    await expect(hybridComposer).toBeVisible({ timeout: 20_000 });
    await expect(
      hybridComposer.getByText('Preserved Raw-only blocks:')
    ).toBeVisible();
    await expect(
      hybridComposer.getByRole('button', { name: 'Save as Raw YAML' })
    ).toBeVisible();
    await hybridComposer.getByLabel('Close modal').click();
  }

  await searchInput.fill(SMOKE_DESCRIPTION);
  await expect(page.getByText(SMOKE_DESCRIPTION).first()).toBeVisible();
  await page.getByLabel('Clear search').click();

  await page.getByLabel('Filter by source').click();
  await page.getByRole('option', { name: 'Raw YAML', exact: true }).click();
  await expect(page.getByText('VALIDATED').first()).toBeVisible();
  await page.getByRole('button', { name: 'Source: Raw YAML' }).click();

  await page
    .getByRole('button', { name: 'Clone to Raw YAML' })
    .first()
    .click();
  const clonedModal = page.getByRole('dialog', { name: 'Raw YAML Revision' });
  await expect(clonedModal).toBeVisible({ timeout: 20_000 });
  await expect(
    clonedModal.getByLabel('Raw OpenTelemetry Collector YAML')
  ).toHaveValue(/# Cloned from AR-IMMS Revision:/);
  await clonedModal.getByRole('button', { name: 'Cancel' }).click();

  const darkOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );
  await page.evaluate(() => document.documentElement.classList.add('light'));
  const lightOverflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth
  );

  expect(darkOverflow).toBe(false);
  expect(lightOverflow).toBe(false);
  expect(serverErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill(identifier);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
}
