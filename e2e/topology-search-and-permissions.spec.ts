import { expect, test, type Page, type Route } from '@playwright/test';

interface MockPrincipal {
  user_id: string;
  username: string;
  email: string;
  display_name: string;
  role: 'IT_ADMIN' | 'OPERATOR' | 'TECHNICIAN';
  status: 'ACTIVE' | 'INACTIVE';
  effective_permissions: string[];
  must_change_password: boolean;
  presence_status: 'ONLINE';
  presence_preference: 'AUTOMATIC';
}

const SITE = {
  id: 'site-1',
  name: 'Site Alpha',
  data_center_id: 'dc-default',
};

const ROOM = {
  id: 'room-1',
  name: 'Room 101',
  site_id: 'site-1',
  status: 'ACTIVE',
  width_mm: 4000,
  depth_mm: 3000,
  grid_snap_mm: 1000,
  layout_revision: 1,
  walkway_cells: [],
};

const RETIRED_ROOM = {
  id: 'room-retired',
  name: 'Archive Room Retired',
  site_id: 'site-1',
  status: 'RETIRED',
  width_mm: 4000,
  depth_mm: 3000,
  grid_snap_mm: 1000,
  layout_revision: 2,
  walkway_cells: [],
};

const RACK = {
  id: 'rack-1',
  name: 'Rack A1',
  u_capacity: 42,
  status: 'ACTIVE',
  location_label: 'C0·R0',
  current_location: {
    room_id: 'room-1',
    column: 0,
    row: 0,
    rotation: 0,
  },
};

const UNPLACED_RACK = {
  id: 'rack-unplaced',
  name: 'Archive Rack Unplaced',
  u_capacity: 24,
  status: 'ACTIVE',
  location_label: null,
  current_location: null,
};

const RETIRED_RACK = {
  id: 'rack-retired',
  name: 'Archive Rack Retired',
  u_capacity: 42,
  status: 'RETIRED',
  location_label: null,
  current_location: null,
};

const PLACED_NODE = {
  id: 'node-placed-1',
  name: 'Node Alpha',
  asset_type: 'NODE',
  model_id: null,
  manufacturer_serial_number: 'SN-9901',
  lifecycle_state: 'ACTIVE',
  agent_id: null,
  current_placement: {
    rack_id: 'rack-1',
    u_position: 4,
  },
};

const UNPLACED_NODE = {
  id: 'node-unplaced-1',
  name: 'Node Spare',
  asset_type: 'NODE',
  model_id: null,
  manufacturer_serial_number: 'SN-9901-SPARE',
  lifecycle_state: 'MAINTENANCE',
  agent_id: null,
  current_placement: null,
};

function requestPath(url: string): string {
  return new URL(url).pathname;
}

async function setupApiMocks(
  page: Page,
  principal: MockPrincipal,
  options?: {
    notificationsStatus?: 200 | 403;
    onAssetSearch?: (_url: URL) => void;
    extraHandler?: (_route: Route, _url: URL) => Promise<boolean>;
  }
) {
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const pathname = url.pathname;

    if (options?.extraHandler && (await options.extraHandler(route, url))) {
      return;
    }

    if (
      request.method() === 'POST' &&
      (pathname === '/api/v1/auth/login' || pathname === '/api/v1/auth/refresh')
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            access_token: 'mock-access-token',
            refresh_token: 'mock-refresh-token',
            token_type: 'Bearer',
            expires_in: 900,
            refresh_expires_at: '2027-01-01T00:00:00Z',
            must_change_password: false,
          },
          meta: { request_id: 'mock-login' },
        }),
      });
      return;
    }

    if (request.method() === 'GET' && pathname === '/api/v1/auth/me') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: principal,
          meta: { request_id: 'mock-me' },
        }),
      });
      return;
    }

    if (
      request.method() === 'POST' &&
      pathname === '/api/v1/auth/me/presence/heartbeat'
    ) {
      await route.fulfill({ status: 204 });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === '/api/v1/ticket-notifications'
    ) {
      const status = options?.notificationsStatus ?? 200;
      if (status === 403) {
        await route.fulfill({
          status: 403,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            type: 'about:blank',
            title: 'Forbidden',
            status: 403,
            detail: 'Ticket notifications unavailable.',
            instance: pathname,
            code: 'FORBIDDEN',
            request_id: 'mock-noti-403',
          }),
        });
        return;
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            items: [
              {
                id: '11111111-1111-4111-8111-111111111111',
                kind: 'created',
                ticket_id: 42,
                ticket_number: 'TK-42',
                ticket_title: 'Verify rack thermal sensor',
                occurred_at: '2026-12-12T06:00:00Z',
                read: false,
              },
            ],
            unread_count: 1,
          },
          meta: { request_id: 'mock-noti' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === '/api/v1/asset-topology/data-centers/default'
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: { id: 'dc-default', name: 'Primary DC' },
          meta: { request_id: 'mock-dc' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === '/api/v1/asset-topology/data-centers/dc-default/sites'
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [SITE],
          meta: { request_id: 'mock-sites' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === `/api/v1/asset-topology/sites/${SITE.id}/rooms`
    ) {
      const statusParam = url.searchParams.get('status') ?? 'ACTIVE';
      const searchParam = url.searchParams.get('search')?.toLowerCase() ?? '';
      if (searchParam) {
        options?.onAssetSearch?.(url);
      }
      const source = statusParam === 'RETIRED' ? [RETIRED_ROOM] : [ROOM];
      const data = searchParam
        ? source.filter((item) => item.name.toLowerCase().includes(searchParam))
        : source;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data,
          meta: { request_id: 'mock-rooms' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      (pathname === `/api/v1/asset-topology/rooms/${ROOM.id}` ||
        pathname === `/api/v1/asset-topology/rooms/${RETIRED_ROOM.id}`)
    ) {
      const room =
        pathname.endsWith(RETIRED_ROOM.id) ? RETIRED_ROOM : ROOM;
      await route.fulfill({
        status: 200,
        headers: { ETag: `"${room.layout_revision}"` },
        contentType: 'application/json',
        body: JSON.stringify({
          data: room,
          meta: { request_id: 'mock-room' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      (pathname === `/api/v1/asset-topology/rooms/${ROOM.id}/map` ||
        pathname === `/api/v1/asset-topology/rooms/${RETIRED_ROOM.id}/map`)
    ) {
      const room =
        pathname.endsWith(`${RETIRED_ROOM.id}/map`) ? RETIRED_ROOM : ROOM;
      await route.fulfill({
        status: 200,
        headers: { ETag: `"${room.layout_revision}"` },
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            id: room.id,
            status: room.status,
            width_mm: 4000,
            depth_mm: 3000,
            grid_snap_mm: 1000,
            grid: { columns: 4, rows: 3, origin: 'lower-left' },
            layout_revision: room.layout_revision,
            walkway_cells: [],
            capacity: {
              total_cells: 12,
              rack_capacity_cells: 12,
              active_rack_count: room.id === ROOM.id ? 1 : 0,
              free_rack_cells: room.id === ROOM.id ? 11 : 12,
            },
            racks:
              room.id === ROOM.id
                ? [
                    {
                      rack_id: RACK.id,
                      name: RACK.name,
                      column: 0,
                      row: 0,
                      rotation: 0,
                      u_capacity: RACK.u_capacity,
                      location_label: 'C0·R0',
                    },
                  ]
                : [],
          },
          meta: { request_id: 'mock-room-map' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === '/api/v1/asset-topology/racks'
    ) {
      const statusParam = url.searchParams.get('status') ?? 'ACTIVE';
      const searchParam = url.searchParams.get('search')?.toLowerCase() ?? '';
      if (searchParam) {
        options?.onAssetSearch?.(url);
      }
      const source =
        statusParam === 'RETIRED' ? [RETIRED_RACK] : [RACK, UNPLACED_RACK];
      const data = searchParam
        ? source.filter((item) => item.name.toLowerCase().includes(searchParam))
        : source;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data,
          meta: { request_id: 'mock-racks' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      (pathname === `/api/v1/asset-topology/racks/${RACK.id}` ||
        pathname === `/api/v1/asset-topology/racks/${UNPLACED_RACK.id}` ||
        pathname === `/api/v1/asset-topology/racks/${RETIRED_RACK.id}`)
    ) {
      const rack =
        [RACK, UNPLACED_RACK, RETIRED_RACK].find((item) =>
          pathname.endsWith(item.id)
        ) ?? RACK;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: rack,
          meta: { request_id: 'mock-rack' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname === '/api/v1/asset-topology/assets'
    ) {
      const search = url.searchParams.get('search')?.toLowerCase() ?? '';
      const isPlacedParam = url.searchParams.get('is_placed');
      const rackIdParam = url.searchParams.get('rack_id');
      if (search) {
        options?.onAssetSearch?.(url);
      }

      let items = [PLACED_NODE, UNPLACED_NODE];
      if (isPlacedParam === 'true') {
        items = items.filter((item) => item.current_placement !== null);
      } else if (isPlacedParam === 'false') {
        items = items.filter((item) => item.current_placement === null);
      }
      if (rackIdParam) {
        items = items.filter(
          (item) => item.current_placement?.rack_id === rackIdParam
        );
      }
      if (search) {
        items = items.filter(
          (item) =>
            item.name.toLowerCase().includes(search) ||
            (item.manufacturer_serial_number ?? '')
              .toLowerCase()
              .includes(search)
        );
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: items,
          pagination: { type: 'cursor', next_cursor: null },
          meta: { request_id: 'mock-assets' },
        }),
      });
      return;
    }

    if (
      request.method() === 'GET' &&
      pathname.startsWith('/api/v1/asset-topology/assets/')
    ) {
      const assetId = pathname.split('/')[5];
      if (pathname.endsWith('/placement-history')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            data: [],
            meta: { request_id: 'mock-history' },
          }),
        });
        return;
      }
      const match =
        [PLACED_NODE, UNPLACED_NODE].find((item) => item.id === assetId) ??
        PLACED_NODE;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: match,
          meta: { request_id: 'mock-asset-detail' },
        }),
      });
      return;
    }

    if (pathname === '/api/v1/tickets/metadata/priorities') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [{ id: 1, label: 'Normal', color: 'cyan' }],
          meta: { request_id: 'mock-priorities' },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [],
        pagination: { type: 'cursor', next_cursor: null },
        meta: { request_id: 'mock-default' },
      }),
    });
  });
}

async function signInMock(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill('user@example.test');
  await page
    .getByRole('textbox', { name: 'Password', exact: true })
    .fill('password-123456');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
}

test('API node search in Asset Management tree selects Room/Rack and opens NodeDetailPanel', async ({
  page,
}) => {
  const searchUrls: URL[] = [];
  await setupApiMocks(
    page,
    {
      user_id: 'admin-1',
      username: 'it-admin-user',
      email: 'admin@example.test',
      display_name: 'IT Admin User',
      role: 'IT_ADMIN',
      status: 'ACTIVE',
      effective_permissions: ['asset:read', 'asset:manage'],
      must_change_password: false,
      presence_status: 'ONLINE',
      presence_preference: 'AUTOMATIC',
    },
    { onAssetSearch: (url) => searchUrls.push(url) }
  );

  await signInMock(page);
  await expect(page).toHaveURL(/\/assets$/);

  // IT_ADMIN with asset:manage permission sees Asset Management action buttons
  await expect(
    page.getByRole('button', { name: 'Register Asset', exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Register Rack', exact: true })
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'New site' })).toBeVisible();

  const searchInput = page.getByRole('searchbox', { name: 'Search topology' });
  await searchInput.fill('SN-9901');

  await expect(
    page.getByRole('region', { name: 'Matching nodes' })
  ).toBeVisible();
  await expect(page.getByText('Rack A1 · U4 · S/N SN-9901')).toBeVisible();
  await expect(
    page.getByText('Unplaced · S/N SN-9901-SPARE')
  ).toBeVisible();
  expect(
    searchUrls.some(
      (url) =>
        requestPath(url.toString()) === '/api/v1/asset-topology/assets' &&
        url.searchParams.get('search') === 'SN-9901' &&
        url.searchParams.get('is_placed') === null
    )
  ).toBe(true);

  await page.getByRole('button', { name: /Node Alpha/i }).click();
  const nodePanel = page.getByRole('complementary', { name: 'Node details' });
  await expect(nodePanel).toBeVisible();
  await expect(nodePanel.getByText('Room 101 · Rack A1 · U4')).toBeVisible();

  await page.getByRole('button', { name: /Node Spare/i }).click();
  await expect(nodePanel.getByText('Node Spare')).toBeVisible();

  // Search unplaced rack, retired rack, and retired room in Asset Management tree
  await searchInput.fill('Archive');
  const archivedRegion = page.getByRole('region', {
    name: 'Matching unplaced and retired topology',
  });
  await expect(archivedRegion).toBeVisible();
  await expect(
    archivedRegion.getByRole('button', { name: /Archive Room Retired/i })
  ).toBeVisible();
  await expect(
    archivedRegion.getByRole('button', { name: /Archive Rack Unplaced/i })
  ).toBeVisible();
  await expect(
    archivedRegion.getByRole('button', { name: /Archive Rack Retired/i })
  ).toBeVisible();

  expect(
    searchUrls.some(
      (url) =>
        requestPath(url.toString()) === '/api/v1/asset-topology/racks' &&
        url.searchParams.get('status') === 'RETIRED' &&
        url.searchParams.get('search') === 'Archive'
    )
  ).toBe(true);
  expect(
    searchUrls.some(
      (url) =>
        requestPath(url.toString()) ===
          `/api/v1/asset-topology/sites/${SITE.id}/rooms` &&
        url.searchParams.get('status') === 'RETIRED' &&
        url.searchParams.get('search') === 'Archive'
    )
  ).toBe(true);

  await archivedRegion
    .getByRole('button', { name: /Archive Rack Retired/i })
    .click();
  const rackPanel = page.getByRole('complementary', { name: 'Rack details' });
  await expect(rackPanel).toBeVisible();
  await expect(rackPanel.getByText('Archive Rack Retired')).toBeVisible();

  await archivedRegion
    .getByRole('button', { name: /Archive Room Retired/i })
    .click();
  const roomPanel = page.getByRole('complementary', { name: 'Room details' });
  await expect(roomPanel).toBeVisible();
  await expect(roomPanel.getByText('Archive Room Retired')).toBeVisible();
});

test('Unified MonitoringHierarchicalTree docked rail, placed node search, and folder toggle', async ({
  page,
}) => {
  const searchUrls: URL[] = [];
  await setupApiMocks(
    page,
    {
      user_id: 'mon-1',
      username: 'mon-user',
      email: 'mon@example.test',
      display_name: 'Monitor User',
      role: 'TECHNICIAN',
      status: 'ACTIVE',
      effective_permissions: ['monitoring:read', 'asset:read'],
      must_change_password: false,
      presence_status: 'ONLINE',
      presence_preference: 'AUTOMATIC',
    },
    { onAssetSearch: (url) => searchUrls.push(url) }
  );

  await signInMock(page);
  await page.goto('/monitoring');

  const rail = page.getByRole('complementary', { name: 'Monitoring topology' });
  await expect(rail).toBeVisible();

  // Collapse & restore docked rail
  await page.getByRole('button', { name: 'Collapse topology rail' }).click();
  await expect(
    page.getByRole('complementary', { name: 'Collapsed topology rail' })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Expand topology rail' }).click();
  await expect(rail).toBeVisible();

  // Search placed nodes only
  const searchInput = page.getByRole('searchbox', { name: 'Search topology' });
  await searchInput.fill('Node Alpha');

  const matchingSection = page.getByRole('region', { name: 'Matching nodes' });
  await expect(matchingSection).toBeVisible();
  await expect(
    matchingSection.getByRole('button', { name: /Node Alpha/i })
  ).toBeVisible();
  await expect(matchingSection.getByText('Node Spare')).toHaveCount(0);
  expect(
    searchUrls.some(
      (url) =>
        url.searchParams.get('search') === 'Node Alpha' &&
        url.searchParams.get('is_placed') === 'true'
    )
  ).toBe(true);
  expect(
    searchUrls.some((url) => url.searchParams.get('status') === 'RETIRED')
  ).toBe(false);

  await matchingSection.getByRole('button', { name: /Node Alpha/i }).click();
  await expect(page).toHaveURL(/\/monitoring\/rack-1\/node-placed-1$/);

  // Clicking a Site toggles expand/collapse without leaving /monitoring/rack-1/node-placed-1
  await rail.getByRole('button', { name: 'Site Alpha', exact: true }).click();
  await expect(page).toHaveURL(/\/monitoring\/rack-1\/node-placed-1$/);
});

test('Permission-based ProtectedRoute, redirects, and TicketNotificationCenter', async ({
  page,
}) => {
  // Case A: Non-admin principal with ticket:read sees notification bell, Alerts & Tickets, and handles 403
  await setupApiMocks(page, {
    user_id: 'op-ticket',
    username: 'op-ticket',
    email: 'op-ticket@example.test',
    display_name: 'Operator Ticket',
    role: 'OPERATOR',
    status: 'ACTIVE',
    effective_permissions: ['asset:read', 'ticket:read'],
    must_change_password: false,
    presence_status: 'ONLINE',
    presence_preference: 'AUTOMATIC',
  });

  await signInMock(page);
  await expect(page).toHaveURL(/\/assets$/);
  await expect(
    page.getByRole('link', { name: 'Tickets', exact: true })
  ).toHaveAttribute('href', '/tickets/me');

  const bell = page.locator('summary[title="Ticket notifications"]');
  await expect(bell).toBeVisible();
  await bell.click();
  await expect(page.getByText('Verify rack thermal sensor')).toBeVisible();

  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await setupApiMocks(
    page,
    {
      user_id: 'op-ticket',
      username: 'op-ticket',
      email: 'op-ticket@example.test',
      display_name: 'Operator Ticket',
      role: 'OPERATOR',
      status: 'ACTIVE',
      effective_permissions: ['asset:read', 'ticket:read'],
      must_change_password: false,
      presence_status: 'ONLINE',
      presence_preference: 'AUTOMATIC',
    },
    { notificationsStatus: 403 }
  );
  await page.reload();
  const bell403 = page.locator('summary[title="Ticket notifications"]');
  await expect(bell403).toBeVisible();
  await bell403.click();
  await expect(
    page.getByText('Ticket notifications are not enabled for this account.')
  ).toBeVisible();

  // Case B: IT_ADMIN (even with ticket:read & ticket:manage) is excluded from Notifications & /tickets/* -> /403
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await setupApiMocks(page, {
    user_id: 'admin-1',
    username: 'it-admin',
    email: 'it-admin@example.test',
    display_name: 'IT Admin',
    role: 'IT_ADMIN',
    status: 'ACTIVE',
    effective_permissions: [
      'user:read',
      'user:manage',
      'ticket:read',
      'ticket:manage',
    ],
    must_change_password: false,
    presence_status: 'ONLINE',
    presence_preference: 'AUTOMATIC',
  });

  await page.evaluate(() => window.sessionStorage.clear());
  await signInMock(page);
  await expect(page).toHaveURL(/\/users$/);
  await expect(
    page.locator('summary[title="Ticket notifications"]')
  ).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: 'Tickets', exact: true })
  ).toHaveCount(0);

  for (const blockedPath of ['/tickets', '/tickets/me', '/tickets/42']) {
    await page.goto(blockedPath);
    await expect(page).toHaveURL(/\/403$/);
  }
  await page.getByRole('link', { name: 'Return to home' }).click();
  await expect(page).toHaveURL(/\/users$/);

  // Case C: Custom principal with only monitoring:read lands on /monitoring cleanly
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await setupApiMocks(page, {
    user_id: 'mon-only',
    username: 'mon-only',
    email: 'mon-only@example.test',
    display_name: 'Monitor Only',
    role: 'OPERATOR',
    status: 'ACTIVE',
    effective_permissions: ['monitoring:read'],
    must_change_password: false,
    presence_status: 'ONLINE',
    presence_preference: 'AUTOMATIC',
  });

  await page.evaluate(() => window.sessionStorage.clear());
  await signInMock(page);
  await expect(page).toHaveURL(/\/monitoring$/);
  await page.goto('/users');
  await expect(page).toHaveURL(/\/403$/);
  await page.getByRole('link', { name: 'Return to home' }).click();
  await expect(page).toHaveURL(/\/monitoring$/);
});

test('OPERATOR with maintenance:manage can manually lock and unlock asset maintenance state', async ({
  page,
}) => {
  const assetState = new Map([
    [PLACED_NODE.id, { ...PLACED_NODE }],
    [UNPLACED_NODE.id, { ...UNPLACED_NODE }],
  ]);
  const recordedPosts: Array<{ assetId: string; body: Record<string, unknown> }> =
    [];

  await setupApiMocks(
    page,
    {
      user_id: 'op-maint',
      username: 'op-maint',
      email: 'op-maint@example.test',
      display_name: 'Operator Maintenance',
      role: 'OPERATOR',
      status: 'ACTIVE',
      effective_permissions: ['asset:read', 'maintenance:manage'],
      must_change_password: false,
      presence_status: 'ONLINE',
      presence_preference: 'AUTOMATIC',
    },
    {
      extraHandler: async (route, url) => {
        const request = route.request();
        const pathname = url.pathname;

        if (
          request.method() === 'GET' &&
          pathname === '/api/v1/asset-topology/assets'
        ) {
          const search = url.searchParams.get('search')?.toLowerCase() ?? '';
          const isPlacedParam = url.searchParams.get('is_placed');
          const rackIdParam = url.searchParams.get('rack_id');

          let items = Array.from(assetState.values());
          if (isPlacedParam === 'true') {
            items = items.filter((item) => item.current_placement !== null);
          } else if (isPlacedParam === 'false') {
            items = items.filter((item) => item.current_placement === null);
          }
          if (rackIdParam) {
            items = items.filter(
              (item) => item.current_placement?.rack_id === rackIdParam
            );
          }
          if (search) {
            items = items.filter((item) =>
              item.name.toLowerCase().includes(search)
            );
          }

          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              data: items,
              pagination: { type: 'cursor', next_cursor: null },
              meta: { request_id: 'mock-assets-stateful' },
            }),
          });
          return true;
        }

        const maintenanceMatch = pathname.match(
          /^\/api\/v1\/asset-topology\/assets\/([^/]+)\/maintenance-state$/
        );
        if (request.method() === 'POST' && maintenanceMatch) {
          const assetId = decodeURIComponent(maintenanceMatch[1]);
          const body = request.postDataJSON() as {
            target_state: 'ACTIVE' | 'MAINTENANCE';
            reason: string;
            ticket_id?: string;
          };
          recordedPosts.push({ assetId, body });

          const current = assetState.get(assetId);
          if (!current) {
            await route.fulfill({ status: 404 });
            return true;
          }

          const updated = { ...current, lifecycle_state: body.target_state };
          assetState.set(assetId, updated);

          // Return flat OpenAPI 200 JSON (no { data, meta } wrapper)
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              id: updated.id,
              name: updated.name,
              lifecycle_state: updated.lifecycle_state,
              reason: body.reason,
              ticket_id: body.ticket_id ?? null,
            }),
          });
          return true;
        }

        if (
          request.method() === 'GET' &&
          pathname.startsWith('/api/v1/asset-topology/assets/') &&
          !pathname.endsWith('/placement-history')
        ) {
          const assetId = decodeURIComponent(pathname.split('/')[5]);
          const match = assetState.get(assetId) ?? PLACED_NODE;
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              data: match,
              meta: { request_id: 'mock-asset-detail-stateful' },
            }),
          });
          return true;
        }

        return false;
      },
    }
  );

  await signInMock(page);
  await expect(page).toHaveURL(/\/assets$/);

  const searchInput = page.getByRole('searchbox', { name: 'Search topology' });
  await searchInput.fill('Node');

  await page.getByRole('button', { name: /Node Alpha/i }).click();
  const nodePanel = page.getByRole('complementary', { name: 'Node details' });
  await expect(nodePanel).toBeVisible();

  await expect(nodePanel.getByRole('button', { name: 'Edit node' })).toHaveCount(0);
  await expect(
    nodePanel.getByRole('button', { name: 'Delete node' })
  ).toHaveCount(0);
  await expect(
    nodePanel.getByRole('button', { name: 'Retire node' })
  ).toHaveCount(0);

  await nodePanel.getByRole('button', { name: 'Enter Maintenance' }).click();
  const lockDialog = page.getByRole('dialog', { name: 'Enter Maintenance' });
  await expect(lockDialog).toBeVisible();
  await lockDialog.getByLabel(/Reason/i).fill('Scheduled PSU swap');
  await lockDialog.getByLabel(/Ticket ID/i).fill('TK-88');
  await lockDialog
    .getByRole('button', { name: 'Confirm Maintenance Lock' })
    .click();

  await expect(lockDialog).toBeHidden();
  await expect(
    nodePanel.getByRole('button', { name: 'Unlock Maintenance' })
  ).toBeVisible();
  await expect(nodePanel.getByText('MAINTENANCE').first()).toBeVisible();
  expect(recordedPosts[0]).toEqual({
    assetId: PLACED_NODE.id,
    body: {
      target_state: 'MAINTENANCE',
      reason: 'Scheduled PSU swap',
      ticket_id: 'TK-88',
    },
  });

  await page.getByRole('button', { name: /Node Spare/i }).click();
  await expect(
    nodePanel.getByRole('button', { name: 'Unlock Maintenance' })
  ).toBeVisible();

  await nodePanel.getByRole('button', { name: 'Unlock Maintenance' }).click();
  const unlockDialog = page.getByRole('dialog', { name: 'Unlock Maintenance' });
  await expect(unlockDialog).toBeVisible();
  await unlockDialog.getByLabel(/Reason/i).fill('Abort cleared manually');
  await unlockDialog.getByRole('button', { name: 'Confirm Unlock' }).click();

  await expect(unlockDialog).toBeHidden();
  await expect(
    nodePanel.getByRole('button', { name: 'Enter Maintenance' })
  ).toBeVisible();
  expect(recordedPosts[1]).toEqual({
    assetId: UNPLACED_NODE.id,
    body: {
      target_state: 'ACTIVE',
      reason: 'Abort cleared manually',
    },
  });
  expect('ticket_id' in recordedPosts[1].body).toBe(false);
});
