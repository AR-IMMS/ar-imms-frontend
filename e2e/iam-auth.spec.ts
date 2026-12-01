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
const LOGIN_PATH = '/api/v1/auth/browser/login';
const REFRESH_PATH = '/api/v1/auth/browser/refresh';
const LOGOUT_PATH = '/api/v1/auth/browser/logout';
const CURRENT_PRINCIPAL_PATH = '/api/v1/auth/me';
const USERS_PATH = '/api/v1/users';
const ROLES_PATH = '/api/v1/iam/roles';

test.beforeEach(() => {
  test.skip(
    !ADMIN_IDENTIFIER || !ADMIN_PASSWORD,
    'Set IAM_E2E_ADMIN_IDENTIFIER and IAM_E2E_ADMIN_PASSWORD to run live IAM E2E tests.'
  );
});

test('browser IAM flow: refresh, create technician, force password change, and guard routes', async ({
  page,
}, testInfo) => {
  const loginRequestPromise = watchRequest(page, LOGIN_PATH, 'POST');
  const loginResponsePromise = watchResponse(page, LOGIN_PATH, 'POST', 200);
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
  expect(adminLogin.must_change_password).toBe(false);
  const loginResponse = await loginResponsePromise;
  expect(loginResponse.headers()['cache-control']).toContain('no-store');
  const adminPrincipal = await responseData(principalResponsePromise);
  expect(adminPrincipal.role).toBe('IT_ADMIN');
  const refreshCookie = (await page.context().cookies()).find(
    (cookie) => cookie.name === '__Secure-arimms_refresh'
  );
  expect(refreshCookie).toBeDefined();
  expect(refreshCookie?.httpOnly).toBe(true);
  expect(refreshCookie?.secure).toBe(true);
  expect(refreshCookie?.path).toBe('/api/v1/auth/browser');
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
  await page.getByRole('link', { name: 'Users' }).click();
  await Promise.all([usersResponsePromise, rolesResponsePromise]);
  await expect(page.getByText('User Management')).toBeVisible();
  expect(injectedUnauthorizedPaths.size).toBe(2);
  expect(protectedRequestHadBearerToken).toBe(true);
  expect(refreshRequests).toHaveLength(1);
  const refreshHeaders = await refreshRequests[0].allHeaders();
  expect(refreshHeaders.origin).toBe(FRONTEND_ORIGIN);
  expect(refreshHeaders['x-csrf-token']).toBeTruthy();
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
  const temporaryPasswordInput = page.getByLabel('Temporary password');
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
    '/api/v1/auth/change-password',
    'POST',
    200
  );
  const passwordChangeRequestPromise = watchRequest(
    page,
    '/api/v1/auth/change-password',
    'POST'
  );
  const technicianPrincipalPromise = watchResponse(
    page,
    CURRENT_PRINCIPAL_PATH,
    'GET',
    200
  );
  await page.getByLabel('New password').fill(newPassword);
  await page.getByLabel('Confirm new password').fill(newPassword);
  await page.getByRole('button', { name: 'Update password' }).click();
  const [passwordChangeResponse, technicianPrincipal] = await Promise.all([
    passwordChangeResponsePromise,
    responseData(technicianPrincipalPromise),
  ]);
  const passwordChangeRequest = await passwordChangeRequestPromise;
  const passwordChangePayload: unknown = JSON.parse(
    passwordChangeRequest.postData() ?? 'null'
  );
  if (
    typeof passwordChangePayload !== 'object' ||
    passwordChangePayload === null ||
    !('new_password' in passwordChangePayload)
  ) {
    throw new Error('Password-change request did not match the IAM contract.');
  }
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

  await page.goto('/tickets');
  await expect(page).toHaveURL(/\/tickets\/me$/);
  await expect(page.getByText('My Tickets')).toBeVisible();
  await saveScreenshot(page, testInfo, '06-technician-restricted-route.png');
});

test('refresh failure clears local browser session and returns to sign in', async ({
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
  const authStorage = await page.evaluate(() => ({
    hasCsrfToken: sessionStorage.getItem('ar-imms:iam:csrf-token') !== null,
    hasLegacyAuth: localStorage.getItem('auth-store') !== null,
  }));
  expect(authStorage).toEqual({ hasCsrfToken: false, hasLegacyAuth: false });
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
  const authStorage = await page.evaluate(() => ({
    hasCsrfToken: sessionStorage.getItem('ar-imms:iam:csrf-token') !== null,
    hasLegacyAuth: localStorage.getItem('auth-store') !== null,
  }));
  expect(authStorage).toEqual({ hasCsrfToken: false, hasLegacyAuth: false });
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

async function responseData(
  responsePromise: Promise<Awaited<ReturnType<typeof watchResponse>>>
): Promise<Record<string, unknown>> {
  const response = await responsePromise;
  const body: unknown = await response.json();
  if (
    typeof body !== 'object' ||
    body === null ||
    !('data' in body) ||
    typeof body.data !== 'object' ||
    body.data === null
  ) {
    throw new Error('IAM response did not contain an object data payload.');
  }
  return body.data as Record<string, unknown>;
}
