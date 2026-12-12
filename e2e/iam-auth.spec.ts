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
const ACCOUNT_SETUP_PATH = '/api/v1/auth/account-setup';
const USERS_PATH = '/api/v1/users';
const ROLES_PATH = '/api/v1/iam/roles';
const REFRESH_TOKEN_STORAGE_KEY = 'ar-imms:iam:refresh-token';
const LEGACY_CSRF_TOKEN_STORAGE_KEY = 'ar-imms:iam:csrf-token';

test.beforeEach(({}, testInfo) => {
  if (
    (!ADMIN_IDENTIFIER || !ADMIN_PASSWORD) &&
    !testInfo.title.startsWith('public account setup') &&
    !testInfo.title.startsWith('mocked user detail')
  ) {
    test.skip(
      'Set IAM_E2E_ADMIN_IDENTIFIER and IAM_E2E_ADMIN_PASSWORD to run live IAM E2E tests.'
    );
  }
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

test('IAM native-token flow: refresh and create account setup email', async ({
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
  await expect(page).toHaveURL(/\/users$/);
  await expect(
    page.getByRole('heading', { name: 'User Management' })
  ).toBeVisible();
  await saveScreenshot(page, testInfo, '01-admin-authenticated-me.png');

  const injectedUnauthorizedPaths = new Set<string>();
  const refreshRequests: Request[] = [];
  let protectedRequestHadBearerToken = false;
  let nextResendErrorStatus: 404 | 409 | 503 | null = null;

  page.on('request', (request) => {
    if (requestPath(request) === REFRESH_PATH) {
      refreshRequests.push(request);
    }
  });

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const pathname = requestPath(request);
    if (
      request.method() === 'POST' &&
      pathname.endsWith('/setup-email/resend') &&
      nextResendErrorStatus !== null
    ) {
      const status = nextResendErrorStatus;
      nextResendErrorStatus = null;
      await route.fulfill({
        status,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: 'about:blank',
          title: 'Account setup email error',
          status,
          detail: 'The setup email could not be queued.',
          instance: pathname,
          code: 'SETUP_EMAIL_ERROR',
          request_id: `playwright-resend-${status}`,
        }),
      });
      return;
    }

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
  expect(createdUser.email).toBe(email);
  expect('temporary_password' in createdUser).toBe(false);
  await expect(page.getByText('User created successfully.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Add User' })).toHaveCount(0);
  await saveScreenshot(page, testInfo, '03-technician-created.png');

  await page
    .getByRole('textbox', { name: 'Search users by username or email' })
    .fill(username);
  await expect(page.getByText(email)).toBeVisible();
  await page
    .getByRole('button', { name: 'View details for Playwright Technician' })
    .click();
  await page
    .getByRole('button', { name: 'Resend account setup email' })
    .click();
  const resendResponsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' &&
      requestPath(response.request()).endsWith('/setup-email/resend')
  );
  await page.getByRole('button', { name: 'Resend setup email' }).click();
  const resendResponse = await resendResponsePromise;
  expect(resendResponse.status()).toBe(202);
  await expect(
    page.getByText('Account setup email queued. Delivery is not guaranteed.')
  ).toBeVisible();

  const resendErrorCases = [
    {
      status: 404 as const,
      message:
        'This account is no longer eligible for an account setup email. The latest user state has been reloaded.',
    },
    {
      status: 409 as const,
      message:
        'This change conflicts with the latest IAM state. Review the refreshed user before trying again.',
    },
    {
      status: 503 as const,
      message:
        'Email service is temporarily unavailable. Please try again later.',
    },
  ];

  for (const { status, message } of resendErrorCases) {
    nextResendErrorStatus = status;
    await page
      .getByRole('button', { name: 'Resend account setup email' })
      .click();
    const errorResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        requestPath(response.request()).endsWith('/setup-email/resend')
    );
    await page.getByRole('button', { name: 'Resend setup email' }).click();
    const errorResponse = await errorResponsePromise;
    expect(errorResponse.status()).toBe(status);
    await expect(page.locator('dialog p[role="alert"]')).toHaveText(message);
    await page.getByRole('button', { name: 'Cancel' }).click();
  }
});

test('mocked user detail handles resend errors and permanent deletion', async ({
  page,
}) => {
  const user = {
    id: 'mocked-setup-user',
    username: 'setup-user',
    email: 'setup-user@example.test',
    display_name: 'Setup User',
    role: 'TECHNICIAN',
    additional_permissions: [],
    effective_permissions: [],
    status: 'ACTIVE',
    must_change_password: true,
    presence_status: 'ONLINE',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };
  let nextStatus: 202 | 404 | 409 | 503 = 404;
  let userExists = true;
  let deleteRequestCount = 0;
  let nextDeleteStatus: 204 | 409 = 409;

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const pathname = requestPath(request);

    if (request.method() === 'POST' && pathname === LOGIN_PATH) {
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
          meta: { request_id: 'mock-admin-login' },
        }),
      });
      return;
    }

    if (request.method() === 'GET' && pathname === CURRENT_PRINCIPAL_PATH) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            user_id: 'mock-admin',
            username: 'mock-admin',
            email: 'admin@example.test',
            display_name: 'Mock Admin',
            role: 'IT_ADMIN',
            status: 'ACTIVE',
            effective_permissions: ['user:read', 'user:manage', 'user:grant'],
            must_change_password: false,
            presence_status: 'ONLINE',
            presence_preference: 'AUTOMATIC',
          },
          meta: { request_id: 'mock-admin-principal' },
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

    if (request.method() === 'GET' && pathname === USERS_PATH) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: userExists ? [user] : [],
          pagination: { type: 'cursor', next_cursor: null },
          meta: { request_id: 'mock-user-list' },
        }),
      });
      return;
    }

    if (
      request.method() === 'DELETE' &&
      pathname === `${USERS_PATH}/${user.id}`
    ) {
      deleteRequestCount += 1;
      const status = nextDeleteStatus;
      if (status === 204) {
        userExists = false;
        await route.fulfill({ status });
      } else {
        await route.fulfill({
          status,
          contentType: 'application/problem+json',
          body: JSON.stringify({
            type: 'about:blank',
            title: 'User cannot be deleted',
            status,
            detail: 'The last active IT Admin cannot be deleted.',
            instance: pathname,
            code: 'USER_DELETE_CONFLICT',
            request_id: 'mock-delete-conflict',
          }),
        });
      }
      return;
    }

    if (request.method() === 'GET' && pathname === `${USERS_PATH}/${user.id}`) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: user,
          meta: { request_id: 'mock-user-detail' },
        }),
      });
      return;
    }

    if (request.method() === 'GET' && pathname === ROLES_PATH) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [
            { code: 'TECHNICIAN', description: 'Technician', permissions: [] },
          ],
          meta: { request_id: 'mock-user-roles' },
        }),
      });
      return;
    }

    if (request.method() === 'GET' && pathname === '/api/v1/iam/permissions') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: [],
          meta: { request_id: 'mock-user-permissions' },
        }),
      });
      return;
    }

    if (
      request.method() === 'POST' &&
      pathname.endsWith('/setup-email/resend')
    ) {
      const status = nextStatus;
      if (status === 202) {
        nextStatus = 404;
        await route.fulfill({
          status,
          contentType: 'application/json',
          body: JSON.stringify({
            data: { expires_at: '2027-01-02T00:00:00Z' },
            meta: { request_id: 'mock-setup-email-queued' },
          }),
        });
        return;
      }
      nextStatus = status === 404 ? 409 : status === 409 ? 503 : 404;
      await route.fulfill({
        status,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          type: 'about:blank',
          title: 'Account setup email error',
          status,
          detail: 'The setup email could not be queued.',
          instance: pathname,
          code: 'SETUP_EMAIL_ERROR',
          request_id: `mock-resend-${status}`,
        }),
      });
      return;
    }

    if (
      request.method() === 'POST' &&
      pathname === `${USERS_PATH}/${user.id}/reset-password`
    ) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            temporary_password: 'must-not-be-rendered',
            must_change_password: true,
          },
          meta: { request_id: 'mock-password-reset' },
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
        meta: { request_id: 'mock-empty-response' },
      }),
    });
  });

  await page.goto('/login');
  await page.getByLabel('Email or username').fill('admin@example.test');
  await page
    .getByRole('textbox', { name: 'Password', exact: true })
    .fill('mock-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
  await expect(page.getByText('User Management')).toBeVisible();
  await page
    .getByRole('button', { name: 'View details for Setup User' })
    .click();

  const errorCases = [
    {
      status: 404,
      message:
        'This account is no longer eligible for an account setup email. The latest user state has been reloaded.',
    },
    {
      status: 409,
      message:
        'This change conflicts with the latest IAM state. Review the refreshed user before trying again.',
    },
    {
      status: 503,
      message:
        'Email service is temporarily unavailable. Please try again later.',
    },
  ];

  for (const { status, message } of errorCases) {
    await page
      .getByRole('button', { name: 'Resend account setup email' })
      .click();
    const responsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        requestPath(response.request()).endsWith('/setup-email/resend')
    );
    await page.getByRole('button', { name: 'Resend setup email' }).click();
    const response = await responsePromise;
    expect(response.status()).toBe(status);
    await expect(page.locator('dialog p[role="alert"]')).toHaveText(message);
    await page.getByRole('button', { name: 'Cancel' }).click();
  }

  const resetFlowPaths: string[] = [];
  page.on('request', (request) => {
    const path = requestPath(request);
    if (
      request.method() === 'POST' &&
      (path === `${USERS_PATH}/${user.id}/reset-password` ||
        path.endsWith('/setup-email/resend'))
    ) {
      resetFlowPaths.push(path);
    }
  });

  const confirmResetAndWaitForResponses = async () => {
    await page.getByRole('button', { name: 'Reset password' }).click();
    const resetResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        requestPath(response.request()) ===
          `${USERS_PATH}/${user.id}/reset-password`
    );
    const setupEmailResponsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        requestPath(response.request()).endsWith('/setup-email/resend')
    );
    await page
      .locator('dialog')
      .getByRole('button', { name: 'Reset password', exact: true })
      .click();
    return Promise.all([resetResponsePromise, setupEmailResponsePromise]);
  };

  nextStatus = 404;
  const [resetResponse, failedSetupEmailResponse] =
    await confirmResetAndWaitForResponses();
  expect(resetResponse.status()).toBe(200);
  expect(failedSetupEmailResponse.status()).toBe(404);
  await expect(page.locator('dialog p[role="alert"]')).toContainText(
    'The password was reset, but the account setup email could not be queued.'
  );
  await page.locator('dialog').getByRole('button', { name: 'Cancel' }).click();

  nextStatus = 202;
  const [successfulResetResponse, successfulSetupEmailResponse] =
    await confirmResetAndWaitForResponses();
  expect(successfulResetResponse.status()).toBe(200);
  expect(successfulSetupEmailResponse.status()).toBe(202);
  expect(resetFlowPaths).toEqual([
    `${USERS_PATH}/${user.id}/reset-password`,
    `${USERS_PATH}/${user.id}/setup-email/resend`,
    `${USERS_PATH}/${user.id}/reset-password`,
    `${USERS_PATH}/${user.id}/setup-email/resend`,
  ]);
  await expect(
    page.getByText(
      'Password reset and account setup email queued. Delivery is not guaranteed.'
    )
  ).toBeVisible();
  await expect(page.getByText('Temporary password — show once')).toHaveCount(0);
  await expect(page.getByLabel('Temporary password')).toHaveCount(0);

  await page.getByRole('button', { name: 'Delete user permanently' }).click();
  await page.locator('dialog').getByRole('button', { name: 'Cancel' }).click();
  expect(deleteRequestCount).toBe(0);

  await page.getByRole('button', { name: 'Delete user permanently' }).click();
  const conflictResponsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' &&
      requestPath(response.request()) === `${USERS_PATH}/${user.id}`
  );
  await page
    .locator('dialog')
    .getByRole('button', { name: 'Delete user permanently' })
    .click();
  const conflictResponse = await conflictResponsePromise;
  expect(conflictResponse.status()).toBe(409);
  await expect(page.locator('dialog p[role="alert"]')).toHaveText(
    'This user cannot be deleted because the request would remove your own account or the last active IT Admin. Ensure another IT Admin is active and try again.'
  );

  nextDeleteStatus = 204;
  await page.locator('dialog').getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Delete user permanently' }).click();
  const deletedResponsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === 'DELETE' &&
      requestPath(response.request()) === `${USERS_PATH}/${user.id}`
  );
  await page
    .locator('dialog')
    .getByRole('button', { name: 'Delete user permanently' })
    .click();
  expect((await deletedResponsePromise).status()).toBe(204);
  await expect(page.getByText('User permanently deleted.')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'View details for Setup User' })
  ).toHaveCount(0);
});

test('public account setup removes its token from the URL and does not sign in', async ({
  page,
}) => {
  const token = randomUUID().replace(/-/g, '').repeat(2);
  const setupRequestPromise = page.waitForRequest(
    (request) =>
      request.method() === 'POST' && requestPath(request) === ACCOUNT_SETUP_PATH
  );
  await page.route(`**${ACCOUNT_SETUP_PATH}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'cache-control': 'no-store' },
      body: JSON.stringify({
        data: { changed: true },
        meta: { request_id: 'playwright-account-setup' },
      }),
    });
  });

  await page.goto(`/account/setup?token=${token}&keep=1`);
  await expect(page).toHaveURL(/\/account\/setup\?keep=1$/);
  await page
    .getByRole('textbox', { name: 'New password', exact: true })
    .fill('E2e-Initial-Password-123!');
  await page
    .getByRole('textbox', { name: 'Confirm new password' })
    .fill('E2e-Initial-Password-123!');
  await page.getByRole('button', { name: 'Set password' }).click();

  const setupRequest = await setupRequestPromise;
  expect(setupRequest.postDataJSON()).toEqual({
    token,
    new_password: 'E2e-Initial-Password-123!',
  });
  const requestHeaders = await setupRequest.allHeaders();
  expect(requestHeaders.authorization).toBeUndefined();
  expect(requestHeaders.cookie).toBeUndefined();
  await expect(
    page.getByRole('heading', { name: 'Account setup complete' })
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Continue to sign in' })
  ).toHaveAttribute('href', '/login');
  expect(
    await page.evaluate(
      (key) => sessionStorage.getItem(key),
      REFRESH_TOKEN_STORAGE_KEY
    )
  ).toBeNull();
});

test('public account setup reports contract errors and honors Retry-After', async ({
  page,
}) => {
  let nextStatus: 400 | 409 | 429 = 400;
  await page.route(`**${ACCOUNT_SETUP_PATH}`, async (route) => {
    const status = nextStatus;
    await route.fulfill({
      status,
      contentType: 'application/problem+json',
      headers:
        status === 429
          ? {
              'Retry-After': '3',
              'Access-Control-Expose-Headers': 'Retry-After',
            }
          : {},
      body: JSON.stringify({
        type: 'about:blank',
        title: 'Account setup error',
        status,
        detail: 'The setup request was rejected.',
        instance: ACCOUNT_SETUP_PATH,
        code: 'ACCOUNT_SETUP_ERROR',
        request_id: `playwright-account-setup-${status}`,
      }),
    });
  });

  const submitWithStatus = async (status: 400 | 409 | 429) => {
    nextStatus = status;
    await page.goto(`/account/setup?token=${randomUUID().replace(/-/g, '')}`);
    await page
      .getByRole('textbox', { name: 'New password', exact: true })
      .fill('E2e-Initial-Password-123!');
    await page
      .getByRole('textbox', { name: 'Confirm new password' })
      .fill('E2e-Initial-Password-123!');

    const responsePromise = page.waitForResponse(
      (response) =>
        response.request().method() === 'POST' &&
        requestPath(response.request()) === ACCOUNT_SETUP_PATH
    );
    await page.getByRole('button', { name: 'Set password' }).click();
    const response = await responsePromise;
    expect(response.status()).toBe(status);
    return response;
  };

  await submitWithStatus(400);
  await expect(page.locator('form p[role="alert"]')).toHaveText(
    'This setup link is invalid or has expired. Ask your administrator to resend it.'
  );

  await submitWithStatus(409);
  await expect(page.locator('form p[role="alert"]')).toHaveText(
    'The account changed before setup could finish. Ask your administrator to resend the setup email.'
  );

  const rateLimitedResponse = await submitWithStatus(429);
  expect(rateLimitedResponse.headers()['retry-after']).toBe('3');
  await expect(page.locator('form p[role="alert"]')).toContainText(
    /Too many setup attempts\. Please wait \d+ seconds/
  );
  await expect(
    page.getByRole('button', { name: /Try again in \d+s/ })
  ).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Set password' })).toBeEnabled({
    timeout: 5000,
  });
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
