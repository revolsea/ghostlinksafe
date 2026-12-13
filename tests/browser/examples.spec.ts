import { expect, test } from '@playwright/test';

test('public refund example starts from a fixed preset only after a click', async ({ page }) => {
  await page.goto('/#example=refund');
  await expect(page.getByRole('heading', { name: 'Transfer playground' })).toBeVisible();
  await expect(page.getByText('No transfers in this session.')).toBeVisible();
  await page.getByRole('button', { name: 'Load refund example' }).click();
  await expect(page.getByRole('status')).toContainText('Refund example ready');
  await expect(page.getByRole('button', { name: 'Claim demo credits' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Simulated balances' })).toContainText('925');
  await page.getByRole('button', { name: 'Advance demo clock 1 min' }).click();
  await page.getByRole('button', { name: 'Refund demo credits' }).click();
  await expect(page.getByRole('status')).toHaveText('75 credits returned to the demo sender.');
  await expect(page.getByRole('region', { name: 'Simulated balances' })).toContainText('1,000');
});

test('public claim example settles and cannot spend or duplicate real assets', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('No wallet. No real funds.')).toBeVisible();
  await page.getByRole('button', { name: 'Load claim example' }).click();
  await page.getByRole('button', { name: 'Claim demo credits' }).click();
  await expect(page.getByRole('status')).toHaveText('25 credits claimed by the demo recipient.');
  await expect(page.getByRole('button', { name: 'Claim demo credits' })).toHaveCount(0);
});
