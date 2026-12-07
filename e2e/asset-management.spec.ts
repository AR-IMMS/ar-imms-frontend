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

  // 1. Verify tree & page load
  await expect(
    page.getByRole('button', { name: 'New site' })
  ).toBeVisible();

  // 2. Create Site
  await page.getByRole('button', { name: 'New site' }).click();
  await page.getByLabel('Site name').fill(siteName);
  const createSiteRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/api/v1/asset-topology/data-centers/') &&
      res.url().endsWith('/sites')
  );
  await page.getByRole('button', { name: 'CREATE SITE' }).click();
  expect((await createSiteRes).status()).toBe(201);
  await expect(page.getByText('SITE PROFILE')).toBeVisible();

  // 3. Create Room A & Room B (4000x3000 mm, 1000 mm snap -> 4x3 cells)
  await createRoomFromSitePanel(page, roomAName, '4000', '3000', '1000');
  await expect(page.getByText('ROOM PROFILE')).toBeVisible();
  await expect(page.getByText('4 × 3 cells').first()).toBeVisible();
  await expect(page.getByText('ORIGIN (0,0)')).toBeVisible();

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
  await page.getByRole('button', { name: 'CREATE RACK' }).click();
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
  await page.getByRole('button', { name: 'MOVE RACK' }).click();
  expect((await moveRes).status()).toBe(200);
  await expect(page.getByText('180° S').first()).toBeVisible();

  // 8. Edit Rack name & u_capacity
  await page.locator('[id^="rack-card-"]').first().hover();
  await page
    .getByRole('button', { name: `Edit ${rackName}` })
    .click();
  await page.getByLabel('Rack name').fill(renamedRack);
  await page.getByLabel('Capacity (U)').fill('48');
  const updateRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'PATCH' &&
      res.url().includes('/api/v1/asset-topology/racks/') &&
      !res.url().includes('/location')
  );
  await page.getByRole('button', { name: 'SAVE CHANGES' }).click();
  expect((await updateRackRes).status()).toBe(200);
  await expect(page.getByText(renamedRack).first()).toBeVisible();
  await expect(page.getByText('0/48U').first()).toBeVisible();

  // 9. Drag-and-drop Rack onto Unmapped Drawer to unplace
  const rackCard = page.locator('[id^="rack-card-"]').first();
  const drawerHeader = page.getByRole('button', { name: /UNMAPPED ASSETS/i });
  await rackCard.dragTo(drawerHeader);
  await expect(page.getByText('RE-LOCATION ASSET // VERIFICATION')).toBeVisible();
  const unplaceRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/location')
  );
  await page.getByRole('button', { name: 'CONFIRM MOVEMENT' }).click();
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
  await page.getByRole('button', { name: 'CREATE SITE' }).click();
  expect((await createSiteRes).status()).toBe(201);

  await createRoomFromSitePanel(page, roomName, '4000', '3000', '1000');
  await page.getByLabel('Place rack at C1·R1').click();
  await page.getByLabel('Rack name').fill(rackName);
  const createRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/racks')
  );
  await page.getByRole('button', { name: 'CREATE RACK' }).click();
  expect((await createRackRes).status()).toBe(201);
  await expect(page.getByText(rackName).first()).toBeVisible();

  // 2. Register Node 1 via Header button -> verify separated Drawer lanes
  await page.getByRole('button', { name: 'Register New Node' }).click();
  await page.getByLabel('Node name').fill(node1Name);
  await page.getByLabel('Manufacturer serial number').fill(`SN-${suffix}`);
  const registerNode1Res = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/assets')
  );
  await page.getByRole('button', { name: 'REGISTER NODE' }).click();
  expect((await registerNode1Res).status()).toBe(201);

  await expect(
    page.getByRole('region', { name: 'Unplaced Racks' })
  ).toBeVisible();
  const unplacedNodesLane = page.getByRole('region', {
    name: 'Unplaced Nodes',
  });
  await expect(unplacedNodesLane).toBeVisible();
  await expect(unplacedNodesLane.getByText(node1Name)).toBeVisible();

  // 3. Edit Node 1 via NodeDetailPanel + verify updated Serial & N/A hardware fields
  await page.getByRole('button', { name: 'Edit node' }).click();
  await page.getByLabel('Node name').fill(node1EditedName);
  await page.getByLabel('Manufacturer serial number').fill(`SN-${suffix}-ED`);
  const updateNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'PATCH' &&
      res.url().includes('/api/v1/asset-topology/assets/') &&
      !res.url().includes('/placement')
  );
  await page.getByRole('button', { name: 'SAVE CHANGES' }).click();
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
  await page.getByRole('button', { name: 'REVIEW MOVEMENT' }).click();
  const placeNode1Res = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/placement')
  );
  await page.getByRole('button', { name: 'CONFIRM MOVEMENT' }).click();
  expect((await placeNode1Res).status()).toBe(201);

  const rackCard = page.locator('[id^="rack-card-"]').first();
  await expect(rackCard.getByText(node1EditedName)).toBeVisible();
  await expect(rackCard.getByText('U5')).toBeVisible();

  // Open RackDetailPanel by clicking rack header & verify placed node + history
  await rackCard.getByText(rackName).first().click();
  await expect(page.getByText('PLACED NODES (1)')).toBeVisible();
  await expect(page.getByText('LOCATION HISTORY')).toBeVisible();

  // Select Node 1 again from RackDetailPanel / RackCard
  await rackCard
    .locator('.draggable-node', { hasText: node1EditedName })
    .click();

  // 5. Retire while placed -> direct RETIRE NODE disabled -> Unmap & Retire Node Now
  await page.getByRole('button', { name: 'Retire node' }).click();
  await expect(
    page.getByRole('button', { name: 'RETIRE NODE', exact: true })
  ).toBeDisabled();
  const unmapBeforeRetireRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/placement')
  );
  const retireNode1Res = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/retire')
  );
  await page
    .getByRole('button', { name: 'Unmap & Retire Node Now', exact: true })
    .click();
  expect((await unmapBeforeRetireRes).status()).toBe(204);
  expect((await retireNode1Res).status()).toBe(204);
  await expect(page.getByText('RETIRED').first()).toBeVisible();

  // Verify retired unplaced node toggle in Drawer (re-expand drawer first)
  await page.getByRole('button', { name: 'Expand drawer', exact: true }).click();
  await expect(unplacedNodesLane.getByText(node1EditedName)).toHaveCount(0);
  await page.getByRole('button', { name: /Show retired/i }).click();
  await expect(unplacedNodesLane.getByText(node1EditedName)).toBeVisible();

  // 6. Register Node 2, drag onto RackCard -> U3 -> drag back to Drawer -> unplaced Retire
  await page.getByRole('button', { name: 'Register New Node' }).click();
  await page.getByLabel('Node name').fill(node2Name);
  const registerNode2Res = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/assets')
  );
  await page.getByRole('button', { name: 'REGISTER NODE' }).click();
  expect((await registerNode2Res).status()).toBe(201);

  // Close NodeDetailPanel temporarily so canvas & RackCard are unobstructed for drag
  await page.getByRole('button', { name: 'Close node panel' }).click();
  const node2Card = unplacedNodesLane.locator('[role="button"]', {
    hasText: node2Name,
  });
  await expect(node2Card).toBeVisible();
  await node2Card.dragTo(rackCard);
  await page.getByRole('button', { name: 'U3', exact: true }).click();
  await page.getByRole('button', { name: 'REVIEW MOVEMENT' }).click();
  const placeNode2Res = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/placement')
  );
  await page.getByRole('button', { name: 'CONFIRM MOVEMENT' }).click();
  expect((await placeNode2Res).status()).toBe(201);
  await expect(rackCard.getByText(node2Name)).toBeVisible();

  // Drag placed Node 2 back to Drawer header to unmap
  const drawerHeader = page.getByRole('button', { name: /UNMAPPED ASSETS/i });
  await rackCard
    .locator('.draggable-node', { hasText: node2Name })
    .dragTo(drawerHeader);
  const dragUnmapRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/placement')
  );
  await page.getByRole('button', { name: 'CONFIRM MOVEMENT' }).click();
  expect((await dragUnmapRes).status()).toBe(204);
  await expect(unplacedNodesLane.getByText(node2Name)).toBeVisible();

  // Select Node 2 from drawer and retire directly (now unplaced)
  await node2Card.click();
  await page.getByRole('button', { name: 'Retire node' }).click();
  const retireNode2Res = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/retire')
  );
  await page.getByRole('button', { name: 'RETIRE NODE', exact: true }).click();
  expect((await retireNode2Res).status()).toBe(204);

  // 7. Pending Ops recovery modal check
  await page.getByRole('button', { name: /Pending Ops/i }).click();
  await expect(
    page.getByText('Pending node lifecycle operations')
  ).toBeVisible();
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
  const pendingStatus = (await pendingOpsRes).status();
  expect([200, 500]).toContain(pendingStatus);
  if (pendingStatus === 200) {
    await expect(
      page
        .getByText('No pending node lifecycle operations')
        .or(page.getByRole('button', { name: 'Retry', exact: true }).first())
    ).toBeVisible();
  } else {
    await expect(
      page.getByText('Could not load pending operations. Try refreshing.')
    ).toBeVisible();
  }
  await page.getByRole('button', { name: 'Close modal', exact: true }).click();

  // 8. Cleanup: Unplace temp Rack via RackDetailPanel, then retire temp Room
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
  await page.getByRole('button', { name: 'CREATE SITE' }).click();
  expect((await createSiteRes).status()).toBe(201);

  await createRoomFromSitePanel(page, roomName, '4000', '3000', '1000');
  await page.getByLabel('Place rack at C1·R1').click();
  await page.getByLabel('Rack name').fill(rackName);
  const createRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/racks')
  );
  await page.getByRole('button', { name: 'CREATE RACK' }).click();
  expect((await createRackRes).status()).toBe(201);

  await page.getByRole('button', { name: 'Register New Node' }).click();
  await page.getByLabel('Node name').fill(nodeName);
  const registerNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().endsWith('/api/v1/asset-topology/assets')
  );
  await page.getByRole('button', { name: 'REGISTER NODE' }).click();
  expect((await registerNodeRes).status()).toBe(201);

  // 2. Generate Node QR via NodeDetailPanel (collapse drawer first so panel is unobstructed)
  const collapseDrawerBtn = page.getByRole('button', {
    name: 'Collapse drawer',
    exact: true,
  });
  await expect(collapseDrawerBtn).toBeVisible();
  await collapseDrawerBtn.click();
  await page.getByRole('button', { name: 'QR', exact: true }).click();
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

  // 4. Verify QR Lookup resolves Rack QR and jumps to RackDetailPanel
  await page.getByRole('button', { name: /QR Lookup/i }).click();
  await page.getByLabel('QR value').fill(rackQrValue);
  const resolveRackRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'GET' &&
      res.url().includes('/api/v1/asset-topology/qr/')
  );
  await page.getByRole('button', { name: 'Resolve QR', exact: true }).click();
  expect((await resolveRackRes).status()).toBe(200);
  await expect(page.getByText(rackName).first()).toBeVisible();
  await page
    .getByRole('button', { name: 'Open in workspace', exact: true })
    .click();
  await expect(page.getByText('RACK DETAIL PROFILE')).toBeVisible();

  // 5. Bulk Label Export (SVG & PDF) for selected Rack + Node
  await page.getByRole('button', { name: /Bulk Label Export/i }).click();
  await page.getByLabel('Search export targets').fill(suffix);
  await page.getByLabel(`Select rack ${rackName}`).check();
  await page.getByLabel(`Select node ${nodeName}`).check();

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

  // 6. Deactivate Node QR & confirm QR Lookup returns 404 inline state
  const expandDrawerBtn = page.getByRole('button', {
    name: 'Expand drawer',
    exact: true,
  });
  if (await expandDrawerBtn.isVisible()) {
    await expandDrawerBtn.click();
  }
  const unplacedNodesLane = page.getByRole('region', {
    name: 'Unplaced Nodes',
  });
  await expect(unplacedNodesLane).toBeVisible();
  await unplacedNodesLane.getByText(nodeName).click();
  await expect(collapseDrawerBtn).toBeVisible();
  await collapseDrawerBtn.click();
  await page.getByRole('button', { name: 'QR', exact: true }).click();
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

  // 7. Cleanup: retire temp Node, unplace temp Rack, retire temp Room
  await page.getByRole('button', { name: 'Retire node' }).click();
  const retireNodeRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'POST' &&
      res.url().includes('/retire')
  );
  await page.getByRole('button', { name: 'RETIRE NODE', exact: true }).click();
  expect((await retireNodeRes).status()).toBe(204);

  await page.getByRole('button', { name: 'Close node panel' }).click();
  await rackCard.getByText(rackName).first().click();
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
  await page.getByRole('button', { name: 'ADD ROOM', exact: true }).click();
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
  await page.getByRole('button', { name: 'CREATE ROOM' }).click();
  expect((await createRoomRes).status()).toBe(201);
}

async function retireCurrentRoom(page: Page) {
  await page.getByRole('button', { name: 'Retire room', exact: true }).click();
  const retireRes = page.waitForResponse(
    (res) =>
      res.request().method() === 'DELETE' &&
      res.url().includes('/api/v1/asset-topology/rooms/')
  );
  await page.getByRole('button', { name: 'RETIRE ROOM', exact: true }).click();
  expect((await retireRes).status()).toBe(204);
}
