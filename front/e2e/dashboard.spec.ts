import { expect, test, type Page } from '@playwright/test';

test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((error) => error.message)).toEqual([]);
});

async function register(page: Page, username: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await page.getByPlaceholder('3-30 letters, numbers or underscore').fill(username);
  await page.getByPlaceholder('At least 8 characters').fill('TestBookmarks42');
  await page.getByRole('button', { name: 'Register and enter' }).click();
  await expect(page.getByRole('main').getByRole('link')).toHaveCount(24);
}

test('pages through users, updates a role and matches exact usernames', async ({ page, request }) => {
  // The first registration in the disposable schema is the administrator.
  await register(page, 'user_manager');
  for (let i = 1; i <= 20; i++) {
    const result = await request.post('/api/auth/register', {
      data: { username: 'member_' + i, password: 'TestBookmarks42' },
    });
    expect(result.ok()).toBe(true);
  }
  await page.getByRole('button', { name: 'Account' }).click();
  await page.getByRole('menuitem', { name: 'User Management' }).click();
  const dialog = page.getByRole('dialog');
  const lookup = dialog.getByLabel('Exact username');
  await expect(lookup).toBeFocused();
  await expect(dialog.getByRole('button', { name: 'Make admin' })).toHaveCount(19);
  await expect(dialog.getByText('member_20')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.getByText('member_20')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Next' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Make admin' }).click();
  await expect(dialog.getByRole('button', { name: 'Make user' })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Previous' }).click();
  await expect(dialog.getByText('member_1', { exact: true })).toBeVisible();
  await lookup.fill('member');
  await lookup.press('Enter');
  await expect(dialog.getByText('No matching user')).toBeVisible();
  await lookup.fill('USER_MANAGER');
  await lookup.press('Enter');
  await expect(dialog.getByText('user_manager', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Make user' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});

test('restores just the first page, appends distinct cards and scopes searches', async ({ page }) => {
  const requests: URL[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith('/api/tags')) requests.push(url);
  });
  await register(page, 'page_reader');
  const cards = page.getByRole('main').getByRole('link');
  expect(requests.map((url) => url.pathname)).toEqual(['/api/tags/page']);
  await page.reload();
  await expect(cards).toHaveCount(24);
  expect(requests).toHaveLength(1);
  const more = page.getByRole('button', { name: 'Load more' });
  await more.click();
  await expect(cards).toHaveCount(29);
  expect(new Set(await cards.evaluateAll((links) => links.map((link) => link.getAttribute('href')))).size).toBe(29);
  expect(requests.at(-1)?.searchParams.get('cursor')).toBeTruthy();
  await expect(more).toHaveCount(0);
  await page.getByRole('button', { name: 'Development', exact: true }).click();
  await expect(cards).toHaveCount(7);
  const search = page.getByPlaceholder('Search your tags...');
  await search.fill('Framework');
  await search.press('Enter');
  await expect(cards).toHaveCount(2);
  await expect(page.getByRole('link', { name: 'Next.js' })).toBeVisible();
  const params = requests.at(-1)!.searchParams;
  expect(params.get('keyword')).toBe('Framework');
  expect(params.has('categoryId')).toBe(true);
  expect(params.has('cursor')).toBe(false);
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(cards).toHaveCount(7);
});

test('opens lazy forms, saves a bookmark and confirms deletion', async ({ page }) => {
  await register(page, 'bookmark_editor');
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'New Category' }).click();
  await expect(dialog.getByLabel('Category Name')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'New Tag' }).click();
  await dialog.getByLabel('Title').fill('Playwright bookmark');
  await dialog.getByLabel('URL').fill('https://example.org/reading');
  await dialog.getByRole('button', { name: 'Save Tag' }).click();
  const link = page.getByRole('link', { name: 'Playwright bookmark' });
  await expect(link).toHaveAttribute('href', 'https://example.org/reading');
  const menu = page.getByRole('button', { name: 'More', exact: true }).first();
  await menu.press('ArrowUp');
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  const confirm = page.getByRole('alertdialog');
  await expect(confirm).toContainText('Playwright bookmark');
  await confirm.getByRole('button', { name: 'Confirm' }).click();
  await expect(link).toHaveCount(0);
  await page.getByRole('button', { name: 'Account' }).click();
  await page.getByRole('menuitem', { name: 'Profile' }).click();
  await expect(dialog.getByLabel('Username')).toHaveValue('bookmark_editor');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Account' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to TagNav' })).toBeVisible();
});

test('preserves the selected language across a mobile reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Language' }).click();
  await page.getByRole('menuitem', { name: '日本語' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.getByRole('heading', { name: 'TagNav にログイン' })).toBeVisible();
});
