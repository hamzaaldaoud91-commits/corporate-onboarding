import { expect, test } from '@playwright/test';

test('Resume and a refresh open the last completed step, and going back keeps the data', async ({ page, request }) => {
  expect((await request.post('/api/demo/reset')).ok()).toBeTruthy();

  await page.goto('/');
  await page.getByRole('link', { name: 'Resume the application of Falcon Tech Solutions FZ-LLC' }).click();

  await expect(page).toHaveURL(/\/stakeholders$/);
  await expect(page.getByRole('heading', { name: 'Stakeholders', level: 2 })).toBeVisible();
  await expect(page.getByText('Daniel Joseph Carter')).toBeVisible();
  await expect(page.getByText('Total ownership: 100%')).toBeVisible();

  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page).toHaveURL(/\/company$/);
  await expect(page.getByLabel('Company type')).toHaveValue('FreeZone');
  await expect(page.getByLabel('Industry')).toHaveValue('it-services');

  await page.getByLabel('Number of staff').selectOption('51-200');
  await page.getByRole('link', { name: /Trade licence/ }).click();
  await expect(page.getByLabel('Licence number')).toHaveValue('CN-1000005');
  await expect(page.getByLabel('Licence number')).toBeDisabled();
  await page.getByRole('link', { name: /Company and account/ }).click();
  await expect(page.getByLabel('Number of staff')).toHaveValue('51-200');

  await page.reload();
  await expect(page).toHaveURL(/\/stakeholders$/);
  await expect(page.getByText('Daniel Joseph Carter')).toBeVisible();

  const url = page.url().replace(/stakeholders$/, 'review');
  await page.goto(url);
  await expect(page).toHaveURL(/\/stakeholders$/);
});
