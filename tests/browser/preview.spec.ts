import { expect, test } from '@playwright/test';

test('create, find by local reference and claim without an outbound request', async ({ page }) => {
  const errors: string[] = [];
  const outgoing: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (new URL(request.url()).origin !== 'http://127.0.0.1:4174') outgoing.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByText('1,000')).toBeVisible();
  await page.getByRole('button', { name: 'Create demo transfer' }).click();
  const localReference = await page.getByLabel('Local reference', { exact: true }).inputValue();
  expect(localReference).toMatch(/^demo-[a-z0-9-]+$/);
  await page.getByLabel('Demo reference or link').fill(localReference);
  await page.getByRole('button', { name: 'Find transfer' }).click();
  await page.getByRole('button', { name: 'Claim demo credits' }).click();
  await expect(page.getByRole('status')).toHaveText('25 credits claimed by the demo recipient.');
  await expect(page.getByText('975')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Claim demo credits' })).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(outgoing).toEqual([]);
});

test('an expired transfer refunds exactly once, then reload resets the session', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create demo transfer' }).click();
  const localReference = await page.getByLabel('Local reference', { exact: true }).inputValue();
  await page.getByRole('button', { name: 'Advance demo clock 1 min' }).click();
  await page.getByRole('button', { name: 'Refund demo credits' }).click();
  await expect(page.getByRole('status')).toHaveText('25 credits returned to the demo sender.');
  await expect(page.getByText('1,000')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Refund demo credits' })).toHaveCount(0);
  await page.reload();
  await page.getByLabel('Demo reference or link').fill(localReference);
  await page.getByRole('button', { name: 'Find transfer' }).click();
  await expect(page.getByLabel('Demo reference or link')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('No transfers in this session.')).toBeVisible();
});

test('mobile layout fits and invalid amounts get focus only after submit', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');
  const amount = page.getByLabel('Amount in demo credits');
  await expect(amount).toHaveAttribute('aria-invalid', 'false');
  await amount.fill('0');
  await expect(amount).toHaveAttribute('aria-invalid', 'false');
  await amount.press('Enter');
  await expect(amount).toBeFocused();
  await expect(amount).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Enter a whole amount')).toBeVisible();
  await amount.fill('10');
  await amount.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Transfer created. Its local reference is ready.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
