import { randomUUID } from 'node:crypto';
import {
  expect,
  test,
  type Page,
  type Request,
  type TestInfo,
} from '@playwright/test';

const FRONTEND_ORIGIN = 'http://localhost:3000';
const ADMIN_IDENTIFIER = process.env.IAM_E2E_ADMIN_IDENTIFIER;
const ADMIN_PASSWORD = process.env.IAM_E2E_ADMIN_PASSWORD;
const LOGIN_PATH = '/api/v1/auth/login';
const REFRESH_PATH = '/api/v1/auth/refresh';
const LOGOUT_PATH = '/api/v1/auth/logout';
const CURRENT_PRINCIPAL_PATH = '/api/v1/auth/me';
const CHANGE_PASSWORD_PATH = '/api/v1/auth/change-password';
const USERS_PATH = '/api/v1/users';
const ROLES_PATH = '/api/v1/iam/roles';
const REFRESH_TOKEN_STORAGE_KEY = 'ar-imms:iam:refresh-token';
const LEGACY_CSRF_TOKEN_STORAGE_KEY = 'ar-imms:iam:csrf-token';

test.beforeEach(() => {
  test.skip(
    !ADMIN_IDENTIFIER || !ADMIN_PASSWORD,
    'Set IAM_E2E_ADMIN_IDENTIFIER and IAM_E2E_ADMIN_PASSWORD to run live IAM E2E tests.'
  );
});

test('user directory filters are sent before cursor pagination', async ({
  page,
}) => {
  const listRequestUrls: URL[] = [];
  await page.route(`**${USERS_PATH}**`, async (route) => {
    if (route.request().method() !== 'GET') {
      await route.continue();
      return;
    }

    const requestUrl = new URL(route.request().url());
    listRequestUrls.push(requestUrl);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          {
            id: 'user-directory-test',
            username: 'alex-operator',
            email: 'alex@example.test',
            display_name: 'Alex Operator',
            role: 'OPERATOR',
            additional_permissions: [],
            effective_permissions: ['user:read'],
            status: 'ACTIVE',
            must_change_password: false,
            created_at: '2026-01-01T00:00:00Z',
            updated_at: '2026-01-01T00:00:00Z',
            presence_status: 'ONLINE',
          },
        ],
        pagination: {
          type: 'cursor',
          next_cursor: requestUrl.searchParams.has('cursor')
            ? null
            : 'next-cursor',
        },
        meta: { request_id: 'playwright-user-directory' },
      }),
    });
  });
  await page.route(`**${ROLES_PATH}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: [
          { code: 'IT_ADMIN', description: 'Administrator', permissions: [] },
          { code: 'OPERATOR', description: 'Operator', permissions: [] },
          { code: 'TECHNICIAN', description: 'Technician', permissions: [] },
        ],
        meta: { request_id: 'playwright-user-roles' },
      }),
    });
  });

  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);

  await page.getByRole('link', { name: 'Users' }).click();
  await expect(page.getByText('alex@example.test')).toBeVisible();
  expect(listRequestUrls).toHaveLength(1);

  const nextPageRequestPromise = page.waitForRequest(
    (request) =>
      request.method() === 'GET' &&
      requestPath(request) === USERS_PATH &&
      new URL(request.url()).searchParams.get('cursor') === 'next-cursor'
  );
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  const nextPageRequest = await nextPageRequestPromise;
  expect(new URL(nextPageRequest.url()).searchParams.get('cursor')).toBe(
    'next-cursor'
  );

  const searchInput = page.getByRole('textbox', {
    name: 'Search users by username or email',
  });
  await searchInput.fill('a');
  await expect(
    page.getByText('Enter at least 2 characters to search.')
  ).toBeVisible();
  await page.waitForTimeout(350);
  expect(listRequestUrls).toHaveLength(2);

  const searchRequestPromise = page.waitForRequest(
    (request) =>
      request.method() === 'GET' &&
      requestPath(request) === USERS_PATH &&
      new URL(request.url()).searchParams.get('search') === 'alex'
  );
  await searchInput.fill('alex');
  const searchRequest = await searchRequestPromise;
  const searchParams = new URL(searchRequest.url()).searchParams;
  expect(searchParams.get('search')).toBe('alex');
  expect(searchParams.has('cursor')).toBe(false);

  const roleRequestPromise = page.waitForRequest(
    (request) =>
      request.method() === 'GET' &&
      requestPath(request) === USERS_PATH &&
      new URL(request.url()).searchParams.get('role') === 'OPERATOR'
  );
  await page.getByRole('button', { name: /Role\s+All/ }).click();
  await page.getByRole('button', { name: 'OPERATOR', exact: true }).click();
  const roleRequest = await roleRequestPromise;
  expect(new URL(roleRequest.url()).searchParams.has('cursor')).toBe(false);

  const statusRequestPromise = page.waitForRequest(
    (request) =>
      request.method() === 'GET' &&
      requestPath(request) === USERS_PATH &&
      new URL(request.url()).searchParams.get('status') === 'ACTIVE'
  );
  await page.getByRole('button', { name: /Status\s+All/ }).click();
  await page
    .getByRole('button', { name: 'ACTIVE', exact: true })
    .first()
    .click();
  const statusRequest = await statusRequestPromise;
  expect(new URL(statusRequest.url()).searchParams.get('role')).toBe(
    'OPERATOR'
  );
  expect(new URL(statusRequest.url()).searchParams.has('cursor')).toBe(false);

  const presenceRequestPromise = page.waitForRequest(
    (request) =>
      request.method() === 'GET' &&
      requestPath(request) === USERS_PATH &&
      new URL(request.url()).searchParams.get('presence_status') === 'ONLINE'
  );
  await page.getByRole('button', { name: /Presence\s+All/ }).click();
  await page
    .getByRole('button', { name: 'Online', exact: true })
    .first()
    .click();
  const presenceRequest = await presenceRequestPromise;
  const combinedFilters = new URL(presenceRequest.url()).searchParams;
  expect(combinedFilters.get('search')).toBe('alex');
  expect(combinedFilters.get('role')).toBe('OPERATOR');
  expect(combinedFilters.get('status')).toBe('ACTIVE');
  expect(combinedFilters.get('presence_status')).toBe('ONLINE');
  expect(combinedFilters.has('cursor')).toBe(false);
});

test('IAM native-token flow: refresh, create technician, force password change, and guard routes', async ({
  page,
}, testInfo) => {
  const loginRequestPromise = watchRequest(page, LOGIN_PATH, 'POST');
  const loginResponsePromise = watchAnyResponse(page, LOGIN_PATH, 'POST');
  const principalResponsePromise = watchResponse(
    page,
    CURRENT_PRINCIPAL_PATH,
    'GET',
    200
  );

  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  const loginRequest = await loginRequestPromise;
  expect((await loginRequest.allHeaders()).origin).toBe(FRONTEND_ORIGIN);

  const adminLogin = await responseData(loginResponsePromise);
  expect(typeof adminLogin.access_token === 'string').toBe(true);
  expect(typeof adminLogin.refresh_token === 'string').toBe(true);
  expect(adminLogin.token_type).toBe('Bearer');
  expect(adminLogin.must_change_password).toBe(false);
  const loginResponse = await loginResponsePromise;
  expect(loginResponse.status()).toBe(200);
  expect(loginResponse.headers()['cache-control']).toContain('no-store');
  const adminPrincipal = await responseData(principalResponsePromise);
  expect(adminPrincipal.role).toBe('IT_ADMIN');
  const initialRefreshToken = await page.evaluate((storageKey) => {
    return window.sessionStorage.getItem(storageKey);
  }, REFRESH_TOKEN_STORAGE_KEY);
  expect(
    typeof initialRefreshToken === 'string' && initialRefreshToken.length >= 32
  ).toBe(true);
  const tokenStorage = await page.evaluate(
    ({ refreshStorageKey, legacyCsrfStorageKey }) => ({
      hasRefreshToken:
        window.sessionStorage.getItem(refreshStorageKey) !== null,
      hasRefreshTokenInLocalStorage:
        window.localStorage.getItem(refreshStorageKey) !== null,
      hasPersistedAccessToken: [
        ...Object.keys(window.sessionStorage),
        ...Object.keys(window.localStorage),
      ].some((key) => /access[_-]?token/i.test(key)),
      hasLegacyCsrfToken:
        window.sessionStorage.getItem(legacyCsrfStorageKey) !== null,
      hasPersistedAuthStore: window.localStorage.getItem('auth-store') !== null,
    }),
    {
      refreshStorageKey: REFRESH_TOKEN_STORAGE_KEY,
      legacyCsrfStorageKey: LEGACY_CSRF_TOKEN_STORAGE_KEY,
    }
  );
  expect(tokenStorage).toEqual({
    hasRefreshToken: true,
    hasRefreshTokenInLocalStorage: false,
    hasPersistedAccessToken: false,
    hasLegacyCsrfToken: false,
    hasPersistedAuthStore: false,
  });
  await expect(page).toHaveURL(/\/tickets$/);
  await expect(page.getByText('Ticket Management')).toBeVisible();
  await saveScreenshot(page, testInfo, '01-admin-authenticated-me.png');

  const injectedUnauthorizedPaths = new Set<string>();
  const refreshRequests: Request[] = [];
  let protectedRequestHadBearerToken = false;

  page.on('request', (request) => {
    if (requestPath(request) === REFRESH_PATH) {
      refreshRequests.push(request);
    }
  });

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const pathname = requestPath(request);
    if (
      request.method() === 'GET' &&
      [USERS_PATH, ROLES_PATH].includes(pathname) &&
      !injectedUnauthorizedPaths.has(pathname)
    ) {
      injectedUnauthorizedPaths.add(pathname);
      protectedRequestHadBearerToken =
        (await request.allHeaders()).authorization?.startsWith('Bearer ') ??
        false;
      await route.fulfill({
        status: 401,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: 'about:blank',
          title: 'Unauthorized',
          status: 401,
          detail: 'The access token has expired.',
          instance: pathname,
          code: 'UNAUTHENTICATED',
          request_id: 'playwright-expired-access-token',
        }),
      });
      return;
    }

    await route.continue();
  });

  const usersResponsePromise = watchResponse(page, USERS_PATH, 'GET', 200);
  const rolesResponsePromise = watchResponse(page, ROLES_PATH, 'GET', 200);
  const refreshResponsePromise = watchResponse(page, REFRESH_PATH, 'POST', 200);
  await page.getByRole('link', { name: 'Users' }).click();
  const [usersResponse, rolesResponse, refreshResponse] = await Promise.all([
    usersResponsePromise,
    rolesResponsePromise,
    refreshResponsePromise,
  ]);
  expect(usersResponse.ok()).toBe(true);
  expect(rolesResponse.ok()).toBe(true);
  expect(refreshResponse.headers()['cache-control']).toContain('no-store');
  await expect(page.getByText('User Management')).toBeVisible();
  expect(injectedUnauthorizedPaths.size).toBe(2);
  expect(protectedRequestHadBearerToken).toBe(true);
  expect(refreshRequests).toHaveLength(1);
  const refreshRequest = refreshRequests[0];
  const refreshHeaders = await refreshRequest.allHeaders();
  expect(refreshHeaders.origin).toBe(FRONTEND_ORIGIN);
  expect(refreshHeaders.authorization).toBeUndefined();
  const refreshPayload = requestData(refreshRequest);
  const rotatedRefreshToken = await page.evaluate((storageKey) => {
    return window.sessionStorage.getItem(storageKey);
  }, REFRESH_TOKEN_STORAGE_KEY);
  expect(
    Object.keys(refreshPayload).length === 1 &&
      refreshPayload.refresh_token === initialRefreshToken &&
      typeof rotatedRefreshToken === 'string' &&
      rotatedRefreshToken !== initialRefreshToken
  ).toBe(true);
  await saveScreenshot(page, testInfo, '02-admin-user-list.png');

  const suffix = randomUUID().replace(/-/g, '').slice(0, 12);
  const username = `e2e-tech-${suffix}`;
  const email = `${username}@example.test`;

  await page.getByRole('button', { name: 'Add User' }).click();
  await page.locator('#new-user-username').fill(username);
  await page.locator('#new-user-email').fill(email);
  await page.locator('#new-user-display-name').fill('Playwright Technician');
  await page.locator('#new-user-role').selectOption('TECHNICIAN');

  const createResponsePromise = watchResponse(page, USERS_PATH, 'POST', 201);
  await page.getByRole('button', { name: 'Create User' }).click();
  const createdUser = await responseData(createResponsePromise);
  expect(createdUser.role).toBe('TECHNICIAN');
  expect(createdUser.must_change_password).toBe(true);
  const responseTemporaryPassword = createdUser.temporary_password;
  if (
    typeof responseTemporaryPassword !== 'string' ||
    responseTemporaryPassword.length === 0
  ) {
    throw new Error(
      'Create-user response did not contain a temporary password.'
    );
  }

  await expect(page.getByText('User Created')).toBeVisible();
  const temporaryPasswordInput = page.getByRole('textbox', {
    name: 'Temporary password',
  });
  const temporaryPassword = await temporaryPasswordInput.inputValue();
  expect(temporaryPassword === responseTemporaryPassword).toBe(true);
  await temporaryPasswordInput.evaluate((element) => {
    if (element instanceof HTMLInputElement) {
      element.type = 'password';
    }
  });
  await saveScreenshot(page, testInfo, '03-technician-created-masked.png');
  await page.getByRole('button', { name: 'Done' }).click();

  await logout(page);
  await signIn(page, email, temporaryPassword);
  await expect(
    page.getByRole('heading', { name: 'Change your password' })
  ).toBeVisible();
  await saveScreenshot(page, testInfo, '04-technician-password-gate.png');

  const newPassword = `E2e-${randomUUID()}-Changed!`;
  const passwordChangeResponsePromise = watchResponse(
    page,
    CHANGE_PASSWORD_PATH,
    'POST',
    200
  );
  const passwordChangeRequestPromise = watchRequest(
    page,
    CHANGE_PASSWORD_PATH,
    'POST'
  );
  const technicianPrincipalPromise = watchResponse(
    page,
    CURRENT_PRINCIPAL_PATH,
    'GET',
    200
  );
  await page
    .getByRole('textbox', { name: 'New password', exact: true })
    .fill(newPassword);
  await page.getByLabel('Confirm new password').fill(newPassword);
  await page.getByRole('button', { name: 'Update password' }).click();
  const [passwordChangeResponse, technicianPrincipal] = await Promise.all([
    passwordChangeResponsePromise,
    responseData(technicianPrincipalPromise),
  ]);
  const passwordChangeRequest = await passwordChangeRequestPromise;
  const passwordChangePayload = requestData(passwordChangeRequest);
  expect(Object.keys(passwordChangePayload)).toEqual(['new_password']);
  expect(passwordChangePayload.new_password === newPassword).toBe(true);
  expect(passwordChangeResponse.ok()).toBe(true);
  expect(technicianPrincipal.role).toBe('TECHNICIAN');
  expect(technicianPrincipal.must_change_password).toBe(false);
  await expect(page).toHaveURL(/\/tickets\/me$/);
  await expect(page.getByText('My Tickets')).toBeVisible();
  await saveScreenshot(page, testInfo, '05-technician-me.png');

  await logout(page);
  const reloginPrincipalPromise = watchResponse(
    page,
    CURRENT_PRINCIPAL_PATH,
    'GET',
    200
  );
  await signIn(page, email, newPassword);
  const reloginPrincipal = await responseData(reloginPrincipalPromise);
  expect(reloginPrincipal.role).toBe('TECHNICIAN');
  expect(reloginPrincipal.must_change_password).toBe(false);
  await expect(page).toHaveURL(/\/tickets\/me$/);

  const refreshBeforeReload = await page.evaluate((storageKey) => {
    return window.sessionStorage.getItem(storageKey);
  }, REFRESH_TOKEN_STORAGE_KEY);
  const restoreResponsePromise = watchResponse(page, REFRESH_PATH, 'POST', 200);
  await page.goto('/tickets');
  await restoreResponsePromise;
  const refreshAfterReload = await page.evaluate((storageKey) => {
    return window.sessionStorage.getItem(storageKey);
  }, REFRESH_TOKEN_STORAGE_KEY);
  expect(
    typeof refreshBeforeReload === 'string' &&
      typeof refreshAfterReload === 'string' &&
      refreshBeforeReload !== refreshAfterReload
  ).toBe(true);
  await expect(page).toHaveURL(/\/tickets\/me$/);
  await expect(page.getByText('My Tickets')).toBeVisible();
  await saveScreenshot(page, testInfo, '06-technician-restricted-route.png');
});

test('refresh failure clears local native-token session and returns to sign in', async ({
  page,
}) => {
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.route('**/api/v1/**', async (route) => {
    const pathname = requestPath(route.request());
    if (pathname === USERS_PATH || pathname === REFRESH_PATH) {
      await route.fulfill({
        status: 401,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: 'about:blank',
          title: 'Unauthorized',
          status: 401,
          detail: 'The session is no longer valid.',
          instance: pathname,
          code: 'UNAUTHENTICATED',
          request_id: 'playwright-refresh-failure',
        }),
      });
      return;
    }
    await route.continue();
  });

  await page.getByRole('link', { name: 'Users' }).click();
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  await expect(page.getByLabel('Email or username')).toBeVisible();
  const authStorage = await page.evaluate(
    ({ refreshStorageKey, legacyCsrfStorageKey }) => ({
      hasRefreshToken: sessionStorage.getItem(refreshStorageKey) !== null,
      hasLegacyCsrfToken: sessionStorage.getItem(legacyCsrfStorageKey) !== null,
      hasLegacyAuth: localStorage.getItem('auth-store') !== null,
    }),
    {
      refreshStorageKey: REFRESH_TOKEN_STORAGE_KEY,
      legacyCsrfStorageKey: LEGACY_CSRF_TOKEN_STORAGE_KEY,
    }
  );
  expect(authStorage).toEqual({
    hasRefreshToken: false,
    hasLegacyCsrfToken: false,
    hasLegacyAuth: false,
  });
});

test('403 does not trigger refresh', async ({ page }) => {
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  const refreshRequests: Request[] = [];
  page.on('request', (request) => {
    if (requestPath(request) === REFRESH_PATH) {
      refreshRequests.push(request);
    }
  });
  await page.route('**/api/v1/users**', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 403,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: 'about:blank',
          title: 'Forbidden',
          status: 403,
          detail: 'User listing is forbidden.',
          instance: USERS_PATH,
          code: 'FORBIDDEN',
          request_id: 'playwright-forbidden',
        }),
      });
      return;
    }
    await route.continue();
  });

  await page.getByRole('link', { name: 'Users' }).click();
  await expect(
    page.getByText('You do not have permission to perform this action.')
  ).toBeVisible();
  expect(refreshRequests).toHaveLength(0);
  await expect(page).not.toHaveURL(/\/login/);
});

test('logout failure still clears local auth state', async ({ page }) => {
  await signIn(page, ADMIN_IDENTIFIER!, ADMIN_PASSWORD!);
  await page.route(`**${LOGOUT_PATH}`, async (route) => {
    await route.fulfill({
      status: 503,
      contentType: 'application/problem+json',
      body: JSON.stringify({
        type: 'about:blank',
        title: 'Service Unavailable',
        status: 503,
        detail: 'Logout service is unavailable.',
        instance: LOGOUT_PATH,
        code: 'SERVICE_UNAVAILABLE',
        request_id: 'playwright-logout-failure',
      }),
    });
  });

  await logout(page);
  const authStorage = await page.evaluate(
    ({ refreshStorageKey, legacyCsrfStorageKey }) => ({
      hasRefreshToken: sessionStorage.getItem(refreshStorageKey) !== null,
      hasLegacyCsrfToken: sessionStorage.getItem(legacyCsrfStorageKey) !== null,
      hasLegacyAuth: localStorage.getItem('auth-store') !== null,
    }),
    {
      refreshStorageKey: REFRESH_TOKEN_STORAGE_KEY,
      legacyCsrfStorageKey: LEGACY_CSRF_TOKEN_STORAGE_KEY,
    }
  );
  expect(authStorage).toEqual({
    hasRefreshToken: false,
    hasLegacyCsrfToken: false,
    hasLegacyAuth: false,
  });
});

async function signIn(page: Page, identifier: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email or username').fill(identifier);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
}

async function logout(page: Page) {
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Logout' }).click();
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
}

async function saveScreenshot(
  page: Page,
  testInfo: TestInfo,
  fileName: string
) {
  await page.screenshot({
    path: testInfo.outputPath(fileName),
    fullPage: true,
    animations: 'disabled',
  });
}

async function watchRequest(
  page: Page,
  pathname: string,
  method: string
): Promise<Request> {
  return page.waitForRequest(
    (request) =>
      request.method() === method && requestPath(request) === pathname
  );
}

async function watchResponse(
  page: Page,
  pathname: string,
  method: string,
  status: number
) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === method &&
      requestPath(response.request()) === pathname &&
      response.status() === status
  );
}

function requestPath(request: Request): string {
  return new URL(request.url()).pathname;
}

function watchAnyResponse(page: Page, pathname: string, method: string) {
  return page.waitForResponse(
    (response) =>
      response.request().method() === method &&
      requestPath(response.request()) === pathname
  );
}

async function responseData(
  responsePromise: Promise<Awaited<ReturnType<typeof watchAnyResponse>>>
): Promise<Record<string, unknown>> {
  const response = await responsePromise;
  const body: unknown = await response.json();
  if (!isRecord(body) || !('data' in body) || !isRecord(body.data)) {
    throw new Error('IAM response did not contain an object data payload.');
  }
  return body.data;
}

function requestData(request: Request): Record<string, unknown> {
  let body: unknown;
  try {
    body = JSON.parse(request.postData() ?? 'null');
  } catch {
    throw new Error('IAM request body was not valid JSON.');
  }

  if (!isRecord(body)) {
    throw new Error('IAM request body did not contain an object payload.');
  }
  return body;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
