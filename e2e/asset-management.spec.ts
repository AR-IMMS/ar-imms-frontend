import { expect, test, type Page } from '@playwright/test';

const ADMIN_IDENTIFIER = process.env.IAM_E2E_ADMIN_IDENTIFIER;
const ADMIN_PASSWORD = process.env.IAM_E2E_ADMIN_PASSWORD;

test.beforeEach(() => {
  if (!ADMIN_IDENTIFIER || !ADMIN_PASSWORD) {
    test.skip(
      true,
      'Set IAM_E2E_ADMIN_IDENTIFIER and IAM_E2E_ADMIN_PASSWORD to run live Asset Management E2E tests.'
    );
  }
});

test('Phase 2 & 3 live asset topology, room map, walkway, and rack lifecycle', async ({
  page,
}) => {
  const suffix = Date.now().toString().slice(-6);
  const siteName = `E2E-Site-${suffix}`;
  const roomAName = `E2E-RoomA-${suffix}`;
  const roomBName = `E2E-RoomB-${suffix}`;
  const rackName = `E2E-Rack-${suffix}`;
  const renamedRack = `${rackName}-Edited`;

  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.goto('/assets');

  // 1. Verify tree, page load, and Unmapped rail tab starts inactive by default
  await expect(
    page.getByRole('button', { name: 'New site' })
  ).toBeVisible();
  await expect(
    page.getByRole('tab', { name: 'Topology' })
  ).toHaveAttribute('aria-selected', 'true');
  await expect(
    page.getByRole('tab', { name: /Archived/i })
  ).toHaveAttribute('aria-selected', 'false');

  // 2. Create Site
  await page.getByRole('button', { name: 'New site' }).click();
  await page.getByLabel('Site name').fill(siteName);
  const createSiteRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/data-centers/') &&
      res.url().endsWith('/sites')
  );
  await page.getByRole('button', { name: 'Create site', exact: true }).click();
  expect((await createSiteRes).status()).toBe(201);
  await expect(page.locator('[aria-label="Site details"]')).toBeVisible();

  // 3. Create Room A & Room B (4000x3000 mm, 1000 mm snap -> 4x3 cells)
  await createRoomFromSitePanel(page, roomAName, '4000', '3000', '1000');
  await expect(page.locator('[aria-label="Room details"]')).toBeVisible();
  await expect(page.getByText('4 × 3 cells').first()).toBeVisible();
  await expect(page.getByText('Origin').first()).toBeVisible();

  // Create Room B from tree Add Room button (hover site row to reveal action)
  await page.getByRole('button', { name: siteName, exact: true }).first().hover();
  await page
    .getByRole('button', { name: `Add room to ${siteName}` })
    .click();
  await fillAndSubmitRoom(page, roomBName, '4000', '3000', '1000');
  await expect(page.getByText(roomBName).first()).toBeVisible();

  // Switch back to Room A via tree (match room row button, not Collapse toggle)
  await page
    .getByRole('button', { name: new RegExp(`^${roomAName}\\b`) })
    .click();
  await expect(page.getByLabel('Place rack at C1·R1')).toBeVisible();

  // 4. Walkway Edit Mode: mark C0·R0 and save
  await page.getByRole('button', { name: 'Toggle walkway edit mode' }).click();
  await expect(
    page.getByRole('region', { name: 'Walkway layout editor' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Toggle walkway at C0·R0' }).click();
  const saveWalkwayRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'PATCH' &&
      res.url().includes('/api/v1/asset-topology/rooms/')
  );
  await page.getByRole('button', { name: 'Save walkways' }).click();
  expect((await saveWalkwayRes).status()).toBe(200);
  await expect(page.getByLabel('Walkway C0·R0')).toBeVisible();

  // 5. Click free cell C1·R1 to create Rack
  await page.getByLabel('Place rack at C1·R1').click();
  await page.getByLabel('Rack name').fill(rackName);
  const createRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/racks')
  );
  await page.getByRole('button', { name: 'Create rack', exact: true }).click();
  expect((await createRackRes).status()).toBe(201);
  await expect(page.getByText(rackName).first()).toBeVisible();
  await expect(page.getByText('0° N').first()).toBeVisible();

  // 6. Quick Rotate +90°
  const rotateRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'PATCH' &&
      res.url().includes('/location')
  );
  await page.locator('[id^="rack-card-"]').first().hover();
  await page
    .getByRole('button', { name: `Rotate ${rackName} 90 degrees` })
    .click();
  expect((await rotateRes).status()).toBe(200);
  await expect(page.getByText('90° E').first()).toBeVisible();

  // 7. Relocate Rack cross-room to Room B cell C2·R0 rotation 180°
  await page.locator('[id^="rack-card-"]').first().hover();
  await page
    .getByRole('button', { name: `Relocate ${rackName}` })
    .click();
  const roomSelect = page.getByLabel('Destination room');
  const roomBOption = await roomSelect
    .locator('option', { hasText: roomBName })
    .getAttribute('value');
  expect(roomBOption).toBeTruthy();
  await roomSelect.selectOption(roomBOption!);
  await page.getByRole('button', { name: 'C2·R0', exact: true }).click();
  await page.getByRole('button', { name: '180°', exact: true }).click();
  const moveRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'PATCH' &&
      res.url().includes('/location')
  );
  await page.getByRole('button', { name: 'Move rack', exact: true }).click();
  expect((await moveRes).status()).toBe(200);
  await expect(page.getByText('180° S').first()).toBeVisible();

  // 8. Edit Rack name & u_capacity via Rack details panel
  if (!(await page.locator('[aria-label="Rack details"]').isVisible())) {
    await page.locator('[id^="rack-card-"]').first().getByText(rackName).first().click();
  }
  await page.getByRole('button', { name: 'Edit rack', exact: true }).click();
  await page.getByLabel('Rack name').fill(renamedRack);
  await page.getByLabel('Capacity (U)').fill('48');
  const updateRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'PATCH' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      !res.url().includes('/location')
  );
  await page.getByRole('button', { name: 'Save changes', exact: true }).click();
  expect((await updateRackRes).status()).toBe(200);
  await expect(page.getByText(renamedRack).first()).toBeVisible();
  await expect(page.getByText('0/48U').first()).toBeVisible();

  // 9. Drag-and-drop Rack onto Left Rail to unplace
  const rackCard = page.locator('[id^="rack-card-"]').first();
  const railDropTarget = page.locator(
    'aside[aria-label="Topology and unmapped assets"]'
  );
  await rackCard.dragTo(railDropTarget);
  await expect(page.getByText(/Confirm Movement for RACK/i)).toBeVisible();
  const unplaceRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/location')
  );
  await page
    .getByRole('button', { name: 'Confirm Movement', exact: true })
    .click();
  expect((await unplaceRes).status()).toBe(200);
  await expect(page.locator('[id^="rack-card-"]')).toHaveCount(0);

  // 10. Cleanup: Retire Room B & Room A (now empty)
  await page
    .getByRole('navigation', { name: 'Workspace location' })
    .getByRole('button', { name: roomBName, exact: true })
    .click();
  await retireCurrentRoom(page);
  await page
    .getByRole('button', { name: new RegExp(`^${roomAName}\\b`) })
    .first()
    .click();
  await retireCurrentRoom(page);
});

test('Phase 4 live node registration, placement, detail panels, unmap & retire, and pending ops', async ({
  page,
}) => {
  const suffix = Date.now().toString().slice(-6);
  const siteName = `E2E-P4-Site-${suffix}`;
  const roomName = `E2E-P4-Room-${suffix}`;
  const rackName = `E2E-P4-Rack-${suffix}`;
  const node1Name = `e2e-node1-${suffix}`;
  const node1EditedName = `${node1Name}-ed`;
  const node2Name = `e2e-node2-${suffix}`;

  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.goto('/assets');

  // 1. Setup temp Site, Room, and placed Rack at C1·R1
  await page.getByRole('button', { name: 'New site' }).click();
  await page.getByLabel('Site name').fill(siteName);
  const createSiteRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/data-centers/') &&
      res.url().endsWith('/sites')
  );
  await page.getByRole('button', { name: 'Create site', exact: true }).click();
  expect((await createSiteRes).status()).toBe(201);

  await createRoomFromSitePanel(page, roomName, '4000', '3000', '1000');
  await page.getByLabel('Place rack at C1·R1').click();
  await page.getByLabel('Rack name').fill(rackName);
  const createRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/racks')
  );
  await page.getByRole('button', { name: 'Create rack', exact: true }).click();
  expect((await createRackRes).status()).toBe(201);
  await expect(page.getByText(rackName).first()).toBeVisible();

  // 2. Register Node 1 via Header button -> verify required indicator & separated Unmapped lanes
  await page.getByRole('button', { name: 'Register Node', exact: true }).click();
  const assetNameInput = page.getByLabel(/Node name/i);
  await expect(assetNameInput).toHaveAttribute('required', '');
  await assetNameInput.fill(node1Name);
  await page.getByLabel(/Manufacturer serial number/i).fill(`SN-${suffix}`);
  const registerNode1Res = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/assets')
  );
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Register Node', exact: true })
    .click();
  expect((await registerNode1Res).status()).toBe(201);

  await page.getByRole('tab', { name: /Archived/i }).click();
  await expect(
    page.getByRole('region', { name: 'Archived Racks' })
  ).toBeVisible();
  const unplacedNodesLane = page.getByRole('region', {
    name: 'Archived Nodes',
  });
  await expect(unplacedNodesLane).toBeVisible();
  await expect(unplacedNodesLane.getByText(node1Name)).toBeVisible();

  // 3. Edit Node 1 via NodeDetailPanel + verify updated Serial & N/A hardware fields
  await page.getByRole('button', { name: 'Edit node' }).click();
  await page.getByLabel(/Node name/i).fill(node1EditedName);
  await page
    .getByLabel(/Manufacturer serial number/i)
    .fill(`SN-${suffix}-ED`);
  const updateNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'PATCH' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      !res.url().includes('/placement')
  );
  await page.getByRole('button', { name: 'Save Changes', exact: true }).click();
  expect((await updateNodeRes).status()).toBe(200);
  await expect(page.getByText(`SN-${suffix}-ED`).first()).toBeVisible();
  await expect(page.getByText('N/A').first()).toBeVisible();

  // 4. Place Node 1 into Rack slot U5 via NodeDetailPanel -> verify RackCard & RackDetailPanel
  await page.getByRole('button', { name: 'Place or move node' }).click();
  const targetRackSelect = page.getByLabel('Target rack');
  const targetRackVal = await targetRackSelect
    .locator('option', { hasText: rackName })
    .getAttribute('value');
  expect(targetRackVal).toBeTruthy();
  await targetRackSelect.selectOption(targetRackVal!);
  await page.getByRole('button', { name: 'U5', exact: true }).click();
  await page
    .getByRole('button', { name: 'Review Movement', exact: true })
    .click();
  const placeNode1Res = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/placement')
  );
  await page
    .getByRole('button', { name: 'Confirm Movement', exact: true })
    .click();
  expect((await placeNode1Res).status()).toBe(201);

  const rackCard = page.locator('[id^="rack-card-"]').first();
  await expect(rackCard.getByText(node1EditedName)).toBeVisible();
  await expect(rackCard.getByText('U5')).toBeVisible();

  // Open RackDetailPanel by clicking rack header & verify placed node + history
  await rackCard.getByText(rackName).first().click();
  const rackDetailsPanel = page.locator('[aria-label="Rack details"]');
  await expect(
    rackDetailsPanel.getByText('Placed nodes', { exact: true })
  ).toBeVisible();
  await expect(
    rackDetailsPanel.getByText('Location history', { exact: true })
  ).toBeVisible();

  // Select Node 1 from RackCard, verify sidebar highlight still works after canvas node click, then re-select Node 1
  await rackCard
    .locator('.draggable-node', { hasText: node1EditedName })
    .click();
  await page.getByRole('tab', { name: 'Topology', exact: true }).click();
  const sidebarRackBtn = page
    .locator('aside')
    .getByRole('button', { name: rackName, exact: true });
  await sidebarRackBtn.click();
  await expect(sidebarRackBtn).toHaveClass(/bg-primary\/10/);
  await rackCard
    .locator('.draggable-node', { hasText: node1EditedName })
    .click();

  // 5. Retire while placed -> direct Retire Node disabled -> Unmap & Retire Node Now (or graceful 503 Pending Ops fallback)
  await page.getByRole('button', { name: 'Retire node' }).click();
  await expect(
    page.getByRole('button', { name: 'Retire Node', exact: true })
  ).toBeDisabled();
  const unmapBeforeRetirePromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/placement')
  );
  const retireNode1Promise = page
    .waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().includes('/retire')
    )
    .catch(() => null);
  await page
    .getByRole('button', { name: 'Unmap & Retire Node Now', exact: true })
    .click();
  const unmapBeforeRetireStatus = (await unmapBeforeRetirePromise).status();
  expect([204, 503]).toContain(unmapBeforeRetireStatus);

  if (unmapBeforeRetireStatus === 204) {
    const retireNode1Res = await retireNode1Promise;
    expect(retireNode1Res?.status()).toBe(204);
    await expect(page.getByText('RETIRED').first()).toBeVisible();

    // Verify retired node appears inside the Show retired exclusive view
    await page.getByRole('tab', { name: /Archived/i }).click();
    await page
      .getByRole('button', { name: 'Show retired', exact: true })
      .click();
    await expect(
      page.getByRole('region', { name: 'Retired Rooms' })
    ).toBeVisible();
    const retiredNodesLane = page.getByRole('region', {
      name: 'Retired Nodes',
    });
    await expect(retiredNodesLane).toBeVisible();
    await expect(retiredNodesLane.getByText(node1EditedName)).toBeVisible();

    // Switch back to Unmapped active view, register Node 2, drag onto RackCard -> U3 -> drag back to Rail -> unplaced Retire
    await page
      .getByRole('button', { name: /Showing retired only/i })
      .click();
    await page
      .getByRole('button', { name: 'Register Node', exact: true })
      .click();
    await page.getByLabel(/Node name/i).fill(node2Name);
    const registerNode2Res = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().endsWith('/api/v1/asset-topology/assets')
    );
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Register Node', exact: true })
      .click();
    expect((await registerNode2Res).status()).toBe(201);

    await page.getByRole('button', { name: 'Close node panel' }).click();
    const node2Card = unplacedNodesLane.locator('[role="button"]', {
      hasText: node2Name,
    });
    await expect(node2Card).toBeVisible();
    await node2Card.dragTo(rackCard);
    await page.getByRole('button', { name: 'U3', exact: true }).click();
    await page
      .getByRole('button', { name: 'Review Movement', exact: true })
      .click();
    const placeNode2Res = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().includes('/placement')
    );
    await page
      .getByRole('button', { name: 'Confirm Movement', exact: true })
      .click();
    expect((await placeNode2Res).status()).toBe(201);
    await expect(rackCard.getByText(node2Name)).toBeVisible();

    // Drag placed Node 2 back to Left Rail to unmap
    const railDropTarget = page.locator(
      'aside[aria-label="Topology and unmapped assets"]'
    );
    await rackCard
      .locator('.draggable-node', { hasText: node2Name })
      .dragTo(railDropTarget);
    const dragUnmapPromise = page.waitForResponse(
      (res) =>
        res.request().method() === 'DELETE' &&
        res.url().includes('/placement')
    );
    await page
      .getByRole('button', { name: 'Confirm Movement', exact: true })
      .click();
    const dragUnmapStatus = (await dragUnmapPromise).status();
    expect([204, 503]).toContain(dragUnmapStatus);

    if (dragUnmapStatus === 204) {
      await expect(unplacedNodesLane.getByText(node2Name)).toBeVisible();
      await node2Card.click();
      await expect(
      page.locator('[aria-label="Node details"]').getByText('ARCHIVED')
    ).toBeVisible();
    await page.getByRole('button', { name: 'Retire node' }).click();
      const retireNode2Res = page.waitForResponse(
        (res) =>
          res.request().method() === 'POST' &&
          res.url().includes('/retire')
      );
      await page
        .getByRole('button', { name: 'RETIRE NODE', exact: true })
        .click();
      expect((await retireNode2Res).status()).toBe(204);
    }
  } else {
    // Staging Fleet gate unavailable -> modal auto-closes & queues operation into Pending Ops
    await expect(
      page.getByText(/Unmap is pending in Fleet gate/i)
    ).toBeVisible();
    await page.getByRole('button', { name: 'Close node panel' }).click();

    await page
      .getByRole('button', { name: 'Register Node', exact: true })
      .click();
    await page.getByLabel(/Node name/i).fill(node2Name);
    const registerNode2Res = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().endsWith('/api/v1/asset-topology/assets')
    );
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Register Node', exact: true })
      .click();
    expect((await registerNode2Res).status()).toBe(201);

    await expect(
      page.locator('[aria-label="Node details"]').getByText('ARCHIVED')
    ).toBeVisible();
    await page.getByRole('button', { name: 'Retire node' }).click();
    const retireNode2Promise = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().includes('/retire')
    );
    await page
      .getByRole('button', { name: 'RETIRE NODE', exact: true })
      .click();
    const retireNode2Status = (await retireNode2Promise).status();
    expect([204, 503]).toContain(retireNode2Status);
    if (retireNode2Status === 503) {
      await expect(
        page.getByText(/Operation is pending in Fleet gate/i).first()
      ).toBeVisible();
    }

    await page.getByRole('tab', { name: /Archived/i }).click();
    await page
      .getByRole('button', { name: 'Show retired', exact: true })
      .click();
    await expect(
      page.getByRole('region', { name: 'Retired Rooms' })
    ).toBeVisible();
    const retiredNodesLane = page.getByRole('region', {
      name: 'Retired Nodes',
    });
    await expect(retiredNodesLane).toBeVisible();
    if (retireNode2Status === 204) {
      await expect(retiredNodesLane.getByText(node2Name)).toBeVisible();
    }
  }

  // 7. Pending Ops recovery modal check
  await page.getByRole('button', { name: /^Pending Ops/i }).click();
  await expect(
    page.getByText('Pending node lifecycle operations')
  ).toBeVisible();
  await expect(
    page.getByLabel('Filter pending ops by Node ID')
  ).toBeVisible();
  const stageSelect = page.getByLabel('Filter by stage');
  await expect(stageSelect).toBeVisible();
  await expect(page.getByLabel('Filter by action')).toBeVisible();
  const refreshPendingBtn = page.getByRole('button', {
    name: 'Refresh',
    exact: true,
  });
  await expect(refreshPendingBtn).toBeEnabled();
  const pendingOpsRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/node-lifecycle-operations')
  );
  await refreshPendingBtn.click();
  expect((await pendingOpsRes).status()).toBe(200);
  await expect(
    page
      .getByText('No pending node lifecycle operations')
      .or(page.getByRole('button', { name: 'Retry', exact: true }).first())
  ).toBeVisible();

  const stageFilterRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/node-lifecycle-operations') &&
      res.url().includes('stage=CORE_CHANGE_PENDING')
  );
  await stageSelect.selectOption('CORE_CHANGE_PENDING');
  expect((await stageFilterRes).status()).toBe(200);
  await stageSelect.selectOption('ALL');
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  // 8. Cleanup when unmap succeeded cleanly
  if (unmapBeforeRetireStatus === 204) {
    await rackCard.getByText(rackName).first().click();
    await page.getByRole('button', { name: 'Unplace rack' }).click();
    const unplaceRackRes = page.waitForResponse(
      (res) =>
        res.request().method() === 'DELETE' &&
        res.url().includes('/location')
    );
    await page.getByRole('button', { name: 'UNPLACE RACK', exact: true }).click();
    expect((await unplaceRackRes).status()).toBe(200);
    await expect(page.locator('[id^="rack-card-"]')).toHaveCount(0);

    await page.getByRole('button', { name: 'Close rack panel', exact: true }).click();
    await retireCurrentRoom(page);
  }
});

test('Phase 5 live QR mapping, QR lookup resolution, bulk PDF/SVG label export, and QR deactivation', async ({
  page,
}) => {
  const suffix = Date.now().toString().slice(-6);
  const siteName = `E2E-P5-Site-${suffix}`;
  const roomName = `E2E-P5-Room-${suffix}`;
  const rackName = `E2E-P5-Rack-${suffix}`;
  const nodeName = `e2e-p5-node-${suffix}`;

  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.goto('/assets');

  // 1. Setup temp Site, Room, Rack at C1·R1, and unplaced Node
  await page.getByRole('button', { name: 'New site' }).click();
  await page.getByLabel('Site name').fill(siteName);
  const createSiteRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/data-centers/') &&
      res.url().endsWith('/sites')
  );
  await page.getByRole('button', { name: 'Create site', exact: true }).click();
  expect((await createSiteRes).status()).toBe(201);

  await createRoomFromSitePanel(page, roomName, '4000', '3000', '1000');
  await page.getByLabel('Place rack at C1·R1').click();
  await page.getByLabel('Rack name').fill(rackName);
  const createRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/racks')
  );
  await page.getByRole('button', { name: 'Create rack', exact: true }).click();
  expect((await createRackRes).status()).toBe(201);

  await page.getByRole('button', { name: 'Register Node', exact: true }).click();
  await page.getByLabel(/Node name/i).fill(nodeName);
  const registerNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/assets')
  );
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Register Node', exact: true })
    .click();
  expect((await registerNodeRes).status()).toBe(201);

  // Place temp Node at U2 in temp Rack so QR Lookup tests real placed location
  await page.getByRole('button', { name: 'Place or move node' }).click();
  const p5TargetRack = page.getByLabel('Target rack');
  const p5TargetRackVal = await p5TargetRack
    .locator('option', { hasText: rackName })
    .getAttribute('value');
  await p5TargetRack.selectOption(p5TargetRackVal!);
  await page.getByRole('button', { name: 'U2', exact: true }).click();
  await page
    .getByRole('button', { name: 'Review Movement', exact: true })
    .click();
  const placeP5NodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/placement')
  );
  await page
    .getByRole('button', { name: 'Confirm Movement', exact: true })
    .click();
  expect((await placeP5NodeRes).status()).toBe(201);

  // 2. Generate Node QR via NodeDetailPanel header button matching RackDetailPanel
  await page.getByRole('button', { name: 'Manage node QR', exact: true }).click();
  const assignNodeQrResPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      res.url().endsWith('/qr')
  );
  await page.getByRole('button', { name: 'Generate QR', exact: true }).click();
  const assignNodeQrRes = await assignNodeQrResPromise;
  expect(assignNodeQrRes.status()).toBe(200);
  const nodeQrBody = (await assignNodeQrRes.json()) as {
    data: { qr_value: string };
  };
  const nodeQrValue = nodeQrBody.data.qr_value;
  expect(nodeQrValue).toBeTruthy();
  await expect(
    page.locator(`img[alt="QR mapping ${nodeQrValue}"]`)
  ).toBeVisible();
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  // 3. Generate Rack QR via RackDetailPanel
  const rackCard = page.locator('[id^="rack-card-"]').first();
  await rackCard.getByText(rackName).first().click();
  await page.getByRole('button', { name: 'Manage rack QR', exact: true }).click();
  const assignRackQrResPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      res.url().endsWith('/qr')
  );
  await page.getByRole('button', { name: 'Generate QR', exact: true }).click();
  const assignRackQrRes = await assignRackQrResPromise;
  expect(assignRackQrRes.status()).toBe(200);
  const rackQrBody = (await assignRackQrRes.json()) as {
    data: { qr_value: string };
  };
  const rackQrValue = rackQrBody.data.qr_value;
  expect(rackQrValue).toBeTruthy();
  await expect(
    page.locator(`img[alt="QR mapping ${rackQrValue}"]`)
  ).toBeVisible();
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();
  await page.getByRole('button', { name: 'Close rack panel', exact: true }).click();

  // 4. Verify QR Lookup resolves BOTH placed Rack & placed Node with actual placement (not Unplaced)
  await page.getByRole('button', { name: /QR Lookup/i }).click();
  await page.getByLabel('QR value').fill(rackQrValue);
  const resolveRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/v1/asset-topology/qr/')
  );
  await page.getByRole('button', { name: 'Resolve QR', exact: true }).click();
  expect((await resolveRackRes).status()).toBe(200);
  const qrLookupDialog = page.getByRole('dialog');
  await expect(qrLookupDialog.getByText(rackName).first()).toBeVisible();
  await expect(qrLookupDialog.getByText(/C1·R1/)).toBeVisible();
  await expect(
    qrLookupDialog.getByText('Unplaced (in Unmapped rail)')
  ).toHaveCount(0);

  await page.getByLabel('QR value').fill(nodeQrValue);
  const resolvePlacedNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/v1/asset-topology/qr/')
  );
  await page.getByRole('button', { name: 'Resolve QR', exact: true }).click();
  expect((await resolvePlacedNodeRes).status()).toBe(200);
  await expect(qrLookupDialog.getByText(nodeName).first()).toBeVisible();
  await expect(qrLookupDialog.getByText(`U2 · ${rackName}`)).toBeVisible();
  await expect(
    qrLookupDialog.getByText('Unplaced (in Unmapped rail)')
  ).toHaveCount(0);

  await page
    .getByRole('button', { name: 'Open in workspace', exact: true })
    .click();
  await expect(page.locator('[aria-label="Node details"]')).toBeVisible();

  // 5. Bulk Label Export (SVG & PDF) for selected Rack + Node
  await page.getByRole('button', { name: /Bulk Label Export/i }).click();
  await page.getByLabel('Search export targets').fill(suffix);
  await page.getByLabel(`Select rack ${rackName}`).check();
  const targetNodeCheckbox = page.getByLabel(`Select node ${nodeName}`);
  const loadMoreBtn = page.getByRole('button', {
    name: 'Load more nodes',
    exact: true,
  });
  for (let i = 0; i < 10 && !(await targetNodeCheckbox.isVisible()); i++) {
    if (!(await loadMoreBtn.isVisible())) break;
    const nextPagePromise = page.waitForResponse(
      (res) =>
        res.request().method() === 'GET' &&
        res.url().includes('/api/v1/asset-topology/assets')
    );
    await loadMoreBtn.click();
    await nextPagePromise;
  }
  await targetNodeCheckbox.check();

  await page.getByRole('button', { name: /SVG Vector/i }).click();
  const svgResPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/labels/svg')
  );
  await page
    .getByRole('button', { name: 'Export & Download SVG', exact: true })
    .click();
  const svgRes = await svgResPromise;
  expect(svgRes.status()).toBe(200);
  expect(svgRes.headers()['content-type'] ?? '').toContain('image/svg+xml');
  await expect(
    page.getByText('Exported SVG label pack successfully.')
  ).toBeVisible();

  await page.getByRole('button', { name: /PDF Document/i }).click();
  const pdfResPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/labels/pdf')
  );
  await page
    .getByRole('button', { name: 'Export & Download PDF', exact: true })
    .click();
  const pdfRes = await pdfResPromise;
  expect(pdfRes.status()).toBe(200);
  expect(pdfRes.headers()['content-type'] ?? '').toContain('application/pdf');
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  // 6. Deactivate Node QR (NodeDetailPanel is still open from step 4) & confirm QR Lookup returns 404 inline state
  await expect(page.locator('[aria-label="Node details"]')).toBeVisible();
  await page.getByRole('button', { name: 'Manage node QR', exact: true }).click();
  await page
    .getByRole('button', { name: 'Deactivate QR', exact: true })
    .click();
  const deactivateRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      res.url().endsWith('/qr')
  );
  await page
    .getByRole('button', { name: 'Confirm Deactivate', exact: true })
    .click();
  expect((await deactivateRes).status()).toBe(200);
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  await page.getByRole('button', { name: /QR Lookup/i }).click();
  await page.getByLabel('QR value').fill(nodeQrValue);
  const resolveInactiveRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/v1/asset-topology/qr/')
  );
  await page.getByRole('button', { name: 'Resolve QR', exact: true }).click();
  expect((await resolveInactiveRes).status()).toBe(404);
  await expect(page.getByText('QR code not found or inactive')).toBeVisible();
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  // 7. Cleanup: unmap & retire temp Node, unplace temp Rack, retire temp Room (tolerant of staging Fleet gate 503)
  await page.getByRole('button', { name: 'Retire node' }).click();
  const unmapP5NodePromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/placement')
  );
  await page
    .getByRole('button', { name: 'Unmap & Retire Node Now', exact: true })
    .click();
  const unmapP5Status = (await unmapP5NodePromise).status();
  expect([204, 503]).toContain(unmapP5Status);

  if (unmapP5Status === 204) {
    await expect(page.getByText('RETIRED').first()).toBeVisible();
    await page.getByRole('button', { name: 'Close node panel' }).click();
    if (!(await page.locator('[aria-label="Rack details"]').isVisible())) {
      await rackCard.getByText(rackName).first().click();
    }
    await page.getByRole('button', { name: 'Unplace rack' }).click();
    const unplaceRackRes = page.waitForResponse(
      (res) =>
        res.request().method() === 'DELETE' &&
        res.url().includes('/location')
    );
    await page.getByRole('button', { name: 'UNPLACE RACK', exact: true }).click();
    expect((await unplaceRackRes).status()).toBe(200);
    await page.getByRole('button', { name: 'Close rack panel', exact: true }).click();
    await retireCurrentRoom(page);
  } else {
    await expect(
      page.getByText(/Unmap is pending in Fleet gate/i)
    ).toBeVisible();
  }
});

test('Phase 6 read-only mode hides all management controls for asset:read-only principal', async ({
  page,
}) => {
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);

  await page.route('**/api/v1/auth/me', async (route) => {
    if (route.request().method() !== 'GET') {
      await route.continue();
      return;
    }
    const res = await route.fetch();
    const body = (await res.json()) as {
      data?: { role?: string; effective_permissions?: string[] };
      role?: string;
      effective_permissions?: string[];
    };
    const target = body.data ?? body;
    target.role = 'OPERATOR';
    target.effective_permissions = [
      'asset:read',
      'monitoring:read',
      'ticket:read',
    ];
    await route.fulfill({ response: res, json: body });
  });

  const authMeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/v1/auth/me')
  );
  await page.goto('/assets');
  expect((await authMeRes).status()).toBe(200);

  await expect(page.getByRole('button', { name: 'QR Lookup' })).toBeVisible();

  const hiddenHeaderAndToolbarLabels = [
    'Pending Ops',
    'Bulk Label Export',
    'Register Node',
    'Register Rack',
    'New site',
    'Toggle walkway edit mode',
    'Edit room dimensions',
  ];
  for (const label of hiddenHeaderAndToolbarLabels) {
    await expect(
      page.getByRole('button', { name: label, exact: true })
    ).toHaveCount(0);
  }

  await page.getByRole('tab', { name: /Archived/i }).click();
  await expect(page.getByRole('button', { name: '+ Node' })).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Register Node', exact: true })
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Register Rack', exact: true })
  ).toHaveCount(0);

  await expect(page.getByRole('button', { name: 'Add room' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Delete site' })).toHaveCount(
    0
  );
  await expect(page.getByRole('button', { name: 'Retire room' })).toHaveCount(
    0
  );
  await expect(page.getByRole('button', { name: 'Delete room' })).toHaveCount(
    0
  );
  await expect(
    page.getByRole('button', { name: 'Walkways' })
  ).toHaveCount(0);

  const firstRackCard = page.locator('[id^="rack-card-"]').first();
  if ((await firstRackCard.count()) > 0) {
    await firstRackCard.click();
    await expect(page.locator('[aria-label="Rack details"]')).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Manage rack QR' })
    ).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Relocate rack' })
    ).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Edit rack' })).toHaveCount(
      0
    );
    await expect(page.getByRole('button', { name: 'Unplace rack' })).toHaveCount(
      0
    );
    await expect(page.getByRole('button', { name: 'Retire rack' })).toHaveCount(
      0
    );
    await expect(page.getByRole('button', { name: 'Delete rack' })).toHaveCount(
      0
    );
  }
});

test('Phase 8 live QR reload persistence, lifecycle retire/unretire, and drag-to-unretire flows', async ({
  page,
}) => {
  const suffix = Date.now().toString().slice(-6);
  const siteName = `E2E-P8-Site-${suffix}`;
  const roomName = `E2E-P8-Room-${suffix}`;
  const rackName = `E2E-P8-Rack-${suffix}`;
  const nodeName = `e2e-p8-node-${suffix}`;

  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.goto('/assets');

  // 1. Setup temp Site, Room (4x3 cells), Rack at C1·R1
  await page.getByRole('button', { name: 'New site' }).click();
  await page.getByLabel('Site name').fill(siteName);
  const createSiteRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/data-centers/') &&
      res.url().endsWith('/sites')
  );
  await page.getByRole('button', { name: 'Create site', exact: true }).click();
  expect((await createSiteRes).status()).toBe(201);

  await createRoomFromSitePanel(page, roomName, '4000', '3000', '1000');
  await page.getByLabel('Place rack at C1·R1').click();
  await page.getByLabel('Rack name').fill(rackName);
  const createRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/racks')
  );
  await page.getByRole('button', { name: 'Create rack', exact: true }).click();
  expect((await createRackRes).status()).toBe(201);

  // 2. Verify AssetModelSelect calls GET /asset-models (200), register Node (none model), and place at U2
  const assetModelsResPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/v1/asset-topology/asset-models')
  );
  await page.getByRole('button', { name: 'Register Node', exact: true }).click();
  expect((await assetModelsResPromise).status()).toBe(200);
  await expect(page.getByLabel(/Asset model/i)).toBeVisible();
  await page.getByLabel(/Node name/i).fill(nodeName);
  const registerNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/assets')
  );
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Register Node', exact: true })
    .click();
  expect((await registerNodeRes).status()).toBe(201);

  await page.getByRole('button', { name: 'Place or move node' }).click();
  const targetRackSelect = page.getByLabel('Target rack');
  const targetRackVal = await targetRackSelect
    .locator('option', { hasText: rackName })
    .getAttribute('value');
  expect(targetRackVal).toBeTruthy();
  await targetRackSelect.selectOption(targetRackVal!);
  await page.getByRole('button', { name: 'U2', exact: true }).click();
  await page
    .getByRole('button', { name: 'Review Movement', exact: true })
    .click();
  const placeNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/placement')
  );
  await page
    .getByRole('button', { name: 'Confirm Movement', exact: true })
    .click();
  expect((await placeNodeRes).status()).toBe(201);

  // 3. Assign QR to Node & Rack -> reload page -> verify both QRs hydrate -> deactivate both
  await page.getByRole('button', { name: 'Manage node QR', exact: true }).click();
  const assignNodeQrPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      res.url().endsWith('/qr')
  );
  await page.getByRole('button', { name: 'Generate QR', exact: true }).click();
  const assignNodeQrRes = await assignNodeQrPromise;
  expect(assignNodeQrRes.status()).toBe(200);
  const nodeQrValue = (
    (await assignNodeQrRes.json()) as { data: { qr_value: string } }
  ).data.qr_value;
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  const rackCard = page.locator('[id^="rack-card-"]').first();
  await rackCard.getByText(rackName).first().click();
  await page.getByRole('button', { name: 'Manage rack QR', exact: true }).click();
  const assignRackQrPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      res.url().endsWith('/qr')
  );
  await page.getByRole('button', { name: 'Generate QR', exact: true }).click();
  const assignRackQrRes = await assignRackQrPromise;
  expect(assignRackQrRes.status()).toBe(200);
  const rackQrValue = (
    (await assignRackQrRes.json()) as { data: { qr_value: string } }
  ).data.qr_value;
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  await page.reload();
  const siteTreeBtn = page
    .getByRole('button', { name: siteName, exact: true })
    .first();
  await expect(siteTreeBtn).toBeVisible();
  const roomTreeBtn = page
    .getByRole('button', { name: new RegExp(`^${roomName}\\b`) })
    .first();
  if (!(await roomTreeBtn.isVisible())) {
    const expandSiteBtn = page.getByRole('button', {
      name: `Expand ${siteName}`,
      exact: true,
    });
    if (await expandSiteBtn.isVisible()) {
      await expandSiteBtn.click();
    } else {
      await siteTreeBtn.click();
    }
  }
  await roomTreeBtn.click();
  const reloadedRackCard = page.locator('[id^="rack-card-"]').first();
  await expect(reloadedRackCard.getByText(rackName).first()).toBeVisible();

  await reloadedRackCard.getByText(rackName).first().click();
  const fetchRackQrPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      res.url().endsWith('/qr')
  );
  await page.getByRole('button', { name: 'Manage rack QR', exact: true }).click();
  expect((await fetchRackQrPromise).status()).toBe(200);
  await expect(
    page.locator(`img[alt="QR mapping ${rackQrValue}"]`)
  ).toBeVisible();
  await page.getByRole('button', { name: 'Deactivate QR', exact: true }).click();
  const deactivateRackQrRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      res.url().endsWith('/qr')
  );
  await page
    .getByRole('button', { name: 'Confirm Deactivate', exact: true })
    .click();
  expect((await deactivateRackQrRes).status()).toBe(200);
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  await reloadedRackCard
    .locator('.draggable-node', { hasText: nodeName })
    .click();
  const fetchNodeQrPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      res.url().endsWith('/qr')
  );
  await page.getByRole('button', { name: 'Manage node QR', exact: true }).click();
  expect((await fetchNodeQrPromise).status()).toBe(200);
  await expect(
    page.locator(`img[alt="QR mapping ${nodeQrValue}"]`)
  ).toBeVisible();
  await page.getByRole('button', { name: 'Deactivate QR', exact: true }).click();
  const deactivateNodeQrRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      res.url().endsWith('/qr')
  );
  await page
    .getByRole('button', { name: 'Confirm Deactivate', exact: true })
    .click();
  expect((await deactivateNodeQrRes).status()).toBe(200);
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  // 4. Register unplaced Node -> Retire -> Retired sidebar exclusive mode + filters -> drag Retired Node onto Rack (U4)
  const retiredNodeName = `e2e-p8-retire-node-${suffix}`;
  await page.getByRole('button', { name: 'Register Node', exact: true }).click();
  await page.getByLabel(/Node name/i).fill(retiredNodeName);
  const registerRetireNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/assets')
  );
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Register Node', exact: true })
    .click();
  expect((await registerRetireNodeRes).status()).toBe(201);

  await expect(
    page.locator('[aria-label="Node details"]').getByText('ARCHIVED')
  ).toBeVisible();
  await page.getByRole('button', { name: 'Retire node', exact: true }).click();
  const retireNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      res.url().endsWith('/retire')
  );
  await page.getByRole('button', { name: 'RETIRE NODE', exact: true }).click();
  const retireNodeStatus = (await retireNodeRes).status();
  expect([204, 503]).toContain(retireNodeStatus);
  await page.getByRole('button', { name: 'Close node panel' }).click();

  await page.getByRole('tab', { name: /Archived/i }).click();
  await page.getByRole('button', { name: 'Show retired', exact: true }).click();
  await expect(
    page.getByRole('button', { name: /Showing retired only/i })
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('region', { name: 'Archived Racks' })
  ).toHaveCount(0);
  await expect(
    page.getByRole('region', { name: 'Archived Nodes' })
  ).toHaveCount(0);
  const retiredFilters = page.getByRole('tablist', {
    name: 'Filter retired assets',
  });
  await expect(retiredFilters.getByRole('tab', { name: 'All' })).toBeVisible();
  await expect(
    retiredFilters.getByRole('tab', { name: /^Rooms \(/ })
  ).toBeVisible();
  await expect(
    retiredFilters.getByRole('tab', { name: /^Racks \(/ })
  ).toBeVisible();
  await expect(
    retiredFilters.getByRole('tab', { name: /^Nodes \(/ })
  ).toBeVisible();

  if (retireNodeStatus === 204) {
    const retiredNodesLane = page.getByRole('region', { name: 'Retired Nodes' });
    const retiredNodeCard = retiredNodesLane.locator('[role="button"]', {
      hasText: retiredNodeName,
    });
    await expect(retiredNodeCard).toBeVisible();
    await retiredNodeCard.dragTo(reloadedRackCard);
    await page.getByRole('button', { name: 'U4', exact: true }).click();
    await page
      .getByRole('button', { name: 'Review Movement', exact: true })
      .click();
    const unretireNodeRes = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().includes('/api/v1/asset-topology/assets/') &&
        res.url().endsWith('/unretire')
    );
    const placeRestoredNodeRes = page.waitForResponse(
      (res) =>
        res.request().method() === 'POST' &&
        res.url().includes('/placement')
    );
    await page
      .getByRole('button', { name: 'Confirm Movement', exact: true })
      .click();
    expect((await unretireNodeRes).status()).toBe(204);
    expect((await placeRestoredNodeRes).status()).toBe(201);
    await expect(reloadedRackCard.getByText(retiredNodeName)).toBeVisible();
    await expect(reloadedRackCard.getByText('U4')).toBeVisible();
  } else {
    await expect(
      page.getByText(/Operation is pending in Fleet gate/i).first()
    ).toBeVisible();
  }
  const resetRetiredBtn = page.getByRole('button', {
    name: /Showing retired only/i,
  });
  if (await resetRetiredBtn.isVisible()) {
    await resetRetiredBtn.click();
  }

  // 5. Create empty Room B + Rack B -> Unplace & Retire Rack Now -> Retired Racks -> drag Retired Rack onto C2·R1
  const roomRetireName = `E2E-P8-RoomB-${suffix}`;
  const rackRetireName = `E2E-P8-RackB-${suffix}`;
  await page.getByRole('tab', { name: 'Topology', exact: true }).click();
  await page
    .getByRole('button', { name: siteName, exact: true })
    .first()
    .hover();
  await page
    .getByRole('button', { name: `Add room to ${siteName}` })
    .click();
  await fillAndSubmitRoom(page, roomRetireName, '4000', '3000', '1000');

  await page.getByLabel('Place rack at C1·R1').click();
  await page.getByLabel('Rack name').fill(rackRetireName);
  const createRackBRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/racks')
  );
  await page.getByRole('button', { name: 'Create rack', exact: true }).click();
  expect((await createRackBRes).status()).toBe(201);

  const rackBCard = page.locator('[id^="rack-card-"]').first();
  if (!(await page.locator('[aria-label="Rack details"]').isVisible())) {
    await rackBCard.getByText(rackRetireName).first().click();
  }
  await page.getByRole('button', { name: 'Retire rack', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Retire Rack', exact: true })
  ).toBeDisabled();
  const unplaceBeforeRetireRack1 = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/location')
  );
  const retireRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      res.url().endsWith('/retire')
  );
  await page
    .getByRole('button', { name: 'Unplace & Retire Rack Now', exact: true })
    .click();
  expect((await unplaceBeforeRetireRack1).status()).toBe(200);
  expect((await retireRackRes).status()).toBe(204);

  const rackDetailsPanel = page.locator('[aria-label="Rack details"]');
  await expect(rackDetailsPanel.getByText('RETIRED')).toBeVisible();
  await page.getByRole('button', { name: 'Close rack panel', exact: true }).click();

  // Active Unmapped lane must exclude retired Rack; Show retired fetches GET /racks?status=RETIRED -> drag to C2·R1 unretire+place
  await page.getByRole('tab', { name: /Archived/i }).click();
  const exitRetiredBtn = page.getByRole('button', {
    name: /Showing retired only/i,
  });
  if (await exitRetiredBtn.isVisible()) {
    await exitRetiredBtn.click();
  }
  await expect(
    page.getByRole('region', { name: 'Archived Racks' }).getByText(rackRetireName)
  ).toHaveCount(0);

  const retiredRacksResPromise = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/v1/asset-topology/racks') &&
      res.url().includes('status=RETIRED')
  );
  await page.getByRole('button', { name: 'Show retired', exact: true }).click();
  expect((await retiredRacksResPromise).status()).toBe(200);

  const retiredRacksLane = page.getByRole('region', { name: 'Retired Racks' });
  const retiredRackCard = retiredRacksLane.locator('[role="button"]', {
    hasText: rackRetireName,
  });
  await expect(retiredRackCard).toBeVisible();

  await retiredRackCard.dragTo(page.getByLabel('Place rack at C2·R1'));
  const unretireRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      res.url().endsWith('/unretire')
  );
  const placeRestoredRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'PATCH' &&
      res.url().includes('/location')
  );
  await page
    .getByRole('button', { name: 'Confirm Movement', exact: true })
    .click();
  expect((await unretireRackRes).status()).toBe(204);
  expect((await placeRestoredRackRes).status()).toBe(200);
  await expect(page.locator('[id^="rack-card-"]').first()).toBeVisible();

  // 6. Retire Rack B & Room B -> verify Retired Room card shows Site name -> drag Retired Room onto Canvas -> RESTORE ROOM -> cleanup
  if (!(await page.locator('[aria-label="Rack details"]').isVisible())) {
    await page
      .locator('[id^="rack-card-"]')
      .first()
      .getByText(rackRetireName)
      .first()
      .click();
  }
  await page.getByRole('button', { name: 'Retire rack', exact: true }).click();
  const unplaceBeforeRetireRack2 = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/location')
  );
  const retireRack2Res = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      res.url().endsWith('/retire')
  );
  await page
    .getByRole('button', { name: 'Unplace & Retire Rack Now', exact: true })
    .click();
  expect((await unplaceBeforeRetireRack2).status()).toBe(200);
  expect((await retireRack2Res).status()).toBe(204);
  await page.getByRole('button', { name: 'Close rack panel', exact: true }).click();

  if (!(await page.locator('[aria-label="Room details"]').isVisible())) {
    await page.getByRole('tab', { name: 'Topology', exact: true }).click();
    await page
      .locator('aside')
      .getByRole('button', { name: siteName, exact: true })
      .first()
      .click();
    const siteDetailsPanel = page.locator('[aria-label="Site details"]');
    await expect(siteDetailsPanel).toBeVisible();
    await siteDetailsPanel
      .getByRole('button', { name: new RegExp(roomRetireName) })
      .click();
  }
  await expect(page.locator('[aria-label="Room details"]')).toBeVisible();
  await retireCurrentRoom(page);

  await page.getByRole('tab', { name: /Archived/i }).click();
  const showRetiredRoomsBtn = page.getByRole('button', {
    name: 'Show retired',
    exact: true,
  });
  if (await showRetiredRoomsBtn.isVisible()) {
    await showRetiredRoomsBtn.click();
  }
  const retiredRoomsLane = page.getByRole('region', { name: 'Retired Rooms' });
  const retiredRoomCard = retiredRoomsLane.locator('[role="button"]', {
    hasText: roomRetireName,
  });
  await expect(retiredRoomCard).toBeVisible();
  await expect(retiredRoomCard.getByText(siteName)).toBeVisible();

  const canvasDropSurface = page
    .locator('.react-transform-wrapper, .blueprint-grid')
    .first();
  await retiredRoomCard.dragTo(canvasDropSurface);
  const unretireRoomRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/rooms/') &&
      res.url().endsWith('/unretire')
  );
  await page.getByRole('button', { name: 'RESTORE ROOM', exact: true }).click();
  expect((await unretireRoomRes).status()).toBe(204);
  await expect(page.locator('[aria-label="Room details"]')).toBeVisible();
  await expect(
    page.locator('[aria-label="Room details"]').getByText(roomRetireName)
  ).toBeVisible();

  await retireCurrentRoom(page);
});

test('Phase 9 live hard-delete (purge) preconditions and cascade-free purge for Node, Rack, Room, and Site', async ({
  page,
}) => {
  const suffix = Date.now().toString().slice(-6);
  const siteName = `E2E-P9-Site-${suffix}`;
  const roomName = `E2E-P9-Room-${suffix}`;
  const rackName = `E2E-P9-Rack-${suffix}`;
  const nodeName = `e2e-p9-node-${suffix}`;

  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.goto('/assets');

  // 1. Setup temp Site -> Room -> Rack at C1·R1 -> unplaced Node
  await page.getByRole('button', { name: 'New site' }).click();
  await page.getByLabel('Site name').fill(siteName);
  const createSiteRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/data-centers/') &&
      res.url().endsWith('/sites')
  );
  await page.getByRole('button', { name: 'Create site', exact: true }).click();
  expect((await createSiteRes).status()).toBe(201);

  await createRoomFromSitePanel(page, roomName, '4000', '3000', '1000');
  await page.getByLabel('Place rack at C1·R1').click();
  await page.getByLabel('Rack name').fill(rackName);
  const createRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/racks')
  );
  await page.getByRole('button', { name: 'Create rack', exact: true }).click();
  expect((await createRackRes).status()).toBe(201);

  await page.getByRole('button', { name: 'Register Node', exact: true }).click();
  await page.getByLabel(/Node name/i).fill(nodeName);
  const registerNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/assets')
  );
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Register Node', exact: true })
    .click();
  expect((await registerNodeRes).status()).toBe(201);

  // 2. Verify active QR blocks Node purge; deactivate QR -> purge Node (204)
  await expect(page.locator('[aria-label="Node details"]')).toBeVisible();
  await page.getByRole('button', { name: 'Manage node QR', exact: true }).click();
  const assignNodeQrRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      res.url().endsWith('/qr')
  );
  await page.getByRole('button', { name: 'Generate QR', exact: true }).click();
  expect((await assignNodeQrRes).status()).toBe(200);
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  await page.getByRole('button', { name: 'Delete node', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(/active QR mapping/i)).toBeVisible();
  await expect(
    dialog.getByRole('button', { name: 'Delete permanently', exact: true })
  ).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('button', { name: 'Manage node QR', exact: true }).click();
  await page.getByRole('button', { name: 'Deactivate QR', exact: true }).click();
  const deactivateQrRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      res.url().endsWith('/qr')
  );
  await page
    .getByRole('button', { name: 'Confirm Deactivate', exact: true })
    .click();
  expect((await deactivateQrRes).status()).toBe(200);
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  await page.getByRole('button', { name: 'Delete node', exact: true }).click();
  const deletePermBtn = dialog.getByRole('button', {
    name: 'Delete permanently',
    exact: true,
  });
  await expect(deletePermBtn).toBeEnabled();
  const purgeAssetRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      res.url().endsWith('/purge')
  );
  await deletePermBtn.click();
  expect((await purgeAssetRes).status()).toBe(204);
  await expect(page.locator('[aria-label="Node details"]')).toHaveCount(0);

  // 3. Verify placed Rack blocks purge -> Unplace Rack -> reopen from Unmapped -> purge Rack (204)
  const rackCard = page.locator('[id^="rack-card-"]').first();
  await rackCard.getByText(rackName).first().click();
  await page.getByRole('button', { name: 'Delete rack', exact: true }).click();
  await expect(
    dialog.getByText(/currently placed in a room/i)
  ).toBeVisible();
  await expect(deletePermBtn).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('button', { name: 'Unplace rack' }).click();
  const unplaceRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/location')
  );
  await page.getByRole('button', { name: 'UNPLACE RACK', exact: true }).click();
  expect((await unplaceRackRes).status()).toBe(200);
  await page.getByRole('button', { name: 'Close rack panel', exact: true }).click();

  await page.getByRole('tab', { name: /Archived/i }).click();
  const unplacedRacksLane = page.getByRole('region', {
    name: 'Archived Racks',
  });
  const unplacedRackCard = unplacedRacksLane.locator('[role="button"]', {
    hasText: rackName,
  });
  await expect(unplacedRackCard).toBeVisible();
  await unplacedRackCard.click();

  await page.getByRole('button', { name: 'Delete rack', exact: true }).click();
  await expect(deletePermBtn).toBeEnabled();
  const purgeRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      res.url().endsWith('/purge')
  );
  await deletePermBtn.click();
  expect((await purgeRackRes).status()).toBe(204);
  await expect(page.locator('[aria-label="Rack details"]')).toHaveCount(0);
  await expect(unplacedRackCard).toHaveCount(0);

  // 4. Retire Room -> verify Site Delete STILL blocks while retired Room exists -> open Retired Room -> purge Room (204)
  await page.getByRole('tab', { name: 'Topology', exact: true }).click();
  const siteTreeBtn = page
    .locator('aside')
    .getByRole('button', { name: siteName, exact: true })
    .first();
  await siteTreeBtn.click();
  await expect(page.locator('[aria-label="Site details"]')).toBeVisible();

  await page.getByRole('button', { name: 'Delete site', exact: true }).click();
  await expect(dialog.getByText(/active room/i)).toBeVisible();
  await expect(deletePermBtn).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page
    .locator('[aria-label="Site details"]')
    .getByRole('button', { name: new RegExp(roomName) })
    .click();
  await expect(page.locator('[aria-label="Room details"]')).toBeVisible();
  await retireCurrentRoom(page);

  await expect(page.locator('[aria-label="Site details"]')).toBeVisible();
  await page.getByRole('button', { name: 'Delete site', exact: true }).click();
  await expect(dialog.getByText(/retired room/i)).toBeVisible();
  await expect(deletePermBtn).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

  await page.getByRole('tab', { name: /Archived/i }).click();
  const showRetiredBtn = page.getByRole('button', {
    name: 'Show retired',
    exact: true,
  });
  if (await showRetiredBtn.isVisible()) {
    await showRetiredBtn.click();
  }
  const retiredRoomsLane = page.getByRole('region', { name: 'Retired Rooms' });
  const retiredRoomCard = retiredRoomsLane.locator('[role="button"]', {
    hasText: roomName,
  });
  await expect(retiredRoomCard).toBeVisible();
  await retiredRoomCard.click();

  await expect(page.locator('[aria-label="Room details"]')).toBeVisible();
  await page.getByRole('button', { name: 'Delete room', exact: true }).click();
  await expect(deletePermBtn).toBeEnabled();
  const purgeRoomRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/rooms/') &&
      res.url().endsWith('/purge')
  );
  await deletePermBtn.click();
  expect((await purgeRoomRes).status()).toBe(204);
  await expect(retiredRoomCard).toHaveCount(0);

  // 5. Select empty Site -> purge Site (204) -> verify Site vanishes from Topology tree
  await expect(page.locator('[aria-label="Site details"]')).toBeVisible();
  await page.getByRole('button', { name: 'Delete site', exact: true }).click();
  await expect(deletePermBtn).toBeEnabled();
  const purgeSiteRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/sites/') &&
      res.url().endsWith('/purge')
  );
  await deletePermBtn.click();
  expect((await purgeSiteRes).status()).toBe(204);
  await page.getByRole('tab', { name: 'Topology', exact: true }).click();
  await expect(
    page.locator('aside').getByRole('button', { name: siteName, exact: true })
  ).toHaveCount(0);
});

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill(identifier);
  await page.getByRole('textbox', { name: 'Password' }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
}

async function createRoomFromSitePanel(
  page: Page,
  name: string,
  widthMm: string,
  depthMm: string,
  snapMm: string
) {
  await page.getByRole('button', { name: 'Add room', exact: true }).click();
  await fillAndSubmitRoom(page, name, widthMm, depthMm, snapMm);
}

async function fillAndSubmitRoom(
  page: Page,
  name: string,
  widthMm: string,
  depthMm: string,
  snapMm: string
) {
  await page.getByLabel('Room name').fill(name);
  await page.getByLabel('Width (mm)').fill(widthMm);
  await page.getByLabel('Depth (mm)').fill(depthMm);
  await page.getByLabel('Grid snap (mm)').fill(snapMm);
  const createRoomRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/rooms')
  );
  await page.getByRole('button', { name: 'Create room', exact: true }).click();
  expect((await createRoomRes).status()).toBe(201);
}

async function retireCurrentRoom(page: Page) {
  await page.getByRole('button', { name: 'Retire room', exact: true }).click();
  const retireRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/rooms/')
  );
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Retire room', exact: true })
    .click();
  expect((await retireRes).status()).toBe(204);
}
