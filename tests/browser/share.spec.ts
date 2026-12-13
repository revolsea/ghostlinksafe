import { expect, test } from '@playwright/test';

test('the sender, held balance, and recipient reflect a real demo state transition', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const balances = page.getByRole('region', { name: 'Simulated balances' });
  await expect(balances.getByText('Sender', { exact: true })).toBeVisible();
  await expect(balances.getByText('Recipient', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Load claim example' }).click();
  await expect(balances.getByText('25 credits held until claim or refund.')).toBeVisible();
  await page.getByRole('button', { name: 'Copy local reference' }).click();
  await expect(page.getByRole('status')).toContainText('Local reference copied.');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/^demo-[a-z0-9-]+$/);
  await page.getByRole('button', { name: 'Claim demo credits' }).click();
  await expect(balances.getByText('25 credits delivered to the recipient.')).toBeVisible();
});

test('a shared example opens cleanly in an independent mobile session', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?campaign=test#example=claim');
  await page.getByRole('button', { name: 'Load claim example' }).click();
  await page.locator('summary').filter({ hasText: 'Share example' }).click();
  await page.getByRole('button', { name: 'Copy refund example link' }).click();
  await expect(page.getByRole('status')).toContainText('Example link copied.');
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toBe('http://127.0.0.1:4174/#example=refund');
  const other = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const phone = await other.newPage();
    await phone.goto(url);
    await expect(phone.getByText('No transfers in this session.')).toBeVisible();
    await expect(phone.getByRole('button', { name: 'Load refund example' })).toHaveAttribute('data-suggested', 'true');
    await phone.getByRole('button', { name: 'Load refund example' }).click();
    await phone.getByRole('button', { name: 'Advance demo clock 1 min' }).click();
    await phone.getByRole('button', { name: 'Refund demo credits' }).click();
    await expect(phone.getByText('75 credits returned to the sender.')).toBeVisible();
  } finally {
    await other.close();
  }
});

test('the share link remains copyable when browser clipboard access is unavailable', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.goto('/');
  await page.locator('summary').filter({ hasText: 'Share example' }).click();
  await page.getByRole('button', { name: 'Copy claim example link' }).click();
  const field = page.getByLabel('Example link', { exact: true });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('http://127.0.0.1:4174/#example=claim');
});
