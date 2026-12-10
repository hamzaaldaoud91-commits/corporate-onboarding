import { Locator, Page, expect, test } from '@playwright/test';
import path from 'node:path';

const sample = (name: string) => path.join(__dirname, '..', 'public', 'samples', name);
const OTP = '123456';

async function verifyOtp(box: Locator, code: string): Promise<void> {
  await box.getByLabel('Verification code').fill(code);
  await box.getByRole('button', { name: 'Verify', exact: true }).click();
}

async function next(page: Page): Promise<void> {
  await page.getByTestId('next').click();
}

test('an RM onboards a company from the lead to a submitted application', async ({ page, request }) => {
  expect((await request.post('/api/demo/reset')).ok()).toBeTruthy();
  expect((await request.put('/api/demo/submission-failure', { data: { enabled: true } })).ok()).toBeTruthy();

  const mobile = `5${Date.now().toString().slice(-8)}`;
  const email = `rm.${Date.now()}@acme-trading.ae`;

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Corporate account applications' })).toBeVisible();
  await expect(page.getByTestId('applications-table').getByRole('row')).toHaveCount(9);
  await page.getByTestId('new-application').click();

  await expect(page.getByRole('heading', { name: 'Lead details and verification' })).toBeVisible();
  await page.getByLabel('Company name').fill('Playwright Trading LLC');
  await page.getByLabel('Representative full name').fill('Sara Ahmed Khan');
  await page.getByLabel('Mobile number').fill(mobile);
  await expect(page.getByTestId('next')).toHaveAttribute('aria-disabled', 'true');

  const mobileBox = page.getByTestId('otp-mobile');
  await mobileBox.getByRole('button', { name: 'Send code by SMS' }).click();
  await verifyOtp(mobileBox, '000000');
  await expect(mobileBox).toContainText('Incorrect code. You have 2 attempt(s) left.');
  await verifyOtp(mobileBox, OTP);
  await expect(mobileBox).toContainText('Mobile number verified');

  await page.getByLabel('Business email').fill(email);
  const emailBox = page.getByTestId('otp-email');
  await emailBox.getByRole('button', { name: 'Send code by email' }).click();
  await verifyOtp(emailBox, OTP);
  await expect(emailBox).toContainText('Business email verified');
  await next(page);

  await expect(page.getByRole('heading', { name: 'Trade licence', level: 2 })).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles(sample('trade-licence.pdf'));
  await expect(page.getByRole('status').filter({ hasText: 'We filled in these details from the document.' })).toBeVisible();
  await expect(page.getByLabel('Licence number')).toHaveValue(/^CN-\d{7}$/);
  await next(page);

  await expect(page.getByRole('heading', { name: 'Company and corporate account details' })).toBeVisible();
  await page.getByLabel('Company type').selectOption('Mainland');
  await page.getByLabel('Number of staff').selectOption('11-50');
  await page.getByRole('combobox', { name: 'Sector', exact: true }).selectOption('trade');
  await page.getByLabel('Industry').selectOption('general-trading');
  await page.getByLabel('Emirate').selectOption('DXB');
  await page.getByLabel('Branch').selectOption('dxb-deira');
  await page.getByLabel('Account currencies').click();
  await page.getByLabel(/^AED/).check();
  await page.getByLabel(/^USD/).check();
  await next(page);

  await expect(page.getByRole('heading', { name: 'Stakeholders', level: 2 })).toBeVisible();
  await expect(page.locator('app-wizard-shell')).toContainText('Draft');
  await page.getByTestId('add-stakeholder').click();
  let dialog = page.getByRole('dialog');
  await dialog.getByText('Individual', { exact: true }).click();
  await dialog.getByLabel('Full name').fill('John Michael Smith');
  await dialog.getByLabel('Nationality').selectOption('US');
  await dialog.getByLabel('Date of birth').fill('1980-04-10');
  await dialog.getByLabel('Passport number').fill('X1234567');
  await dialog.getByLabel('Role').selectOption('shareholder');
  await dialog.getByLabel('Ownership').fill('60');
  await expect(dialog.getByTestId('us-section')).toBeVisible();
  await dialog.getByTestId('save-stakeholder').click();
  await expect(dialog.getByText('Please enter a valid TIN/SSN (9 digits)')).toBeVisible();
  await dialog.getByLabel('TIN / SSN').fill('123456789');
  await dialog.getByLabel('US address').fill('10 Main Street');
  await dialog.getByLabel('City').fill('Austin');
  await dialog.getByLabel('State').selectOption('TX');
  await dialog.getByLabel('ZIP code').fill('73301');
  await dialog.getByTestId('save-stakeholder').click();
  await expect(dialog).toBeHidden();

  await page.getByTestId('add-stakeholder').click();
  dialog = page.getByRole('dialog');
  await dialog.getByText('Entity', { exact: true }).click();
  await dialog.getByLabel('Entity name').fill('Acme Holdings Ltd');
  await dialog.getByLabel('Country of incorporation').selectOption('GB');
  await dialog.getByLabel('Registration number').fill('01234567');
  await dialog.getByLabel('Role').selectOption('shareholder');
  await dialog.getByLabel('Ownership').fill('40');
  await dialog.getByTestId('save-stakeholder').click();
  await expect(page.getByText('Total ownership: 100%')).toBeVisible();
  await next(page);

  await expect(page.getByRole('heading', { name: 'Supporting documents' })).toBeVisible();
  const moa = page.getByTestId('document-moa');
  await moa.locator('input[type="file"]').setInputFiles(sample('company-document.pdf'));
  await expect(moa).toContainText('Uploaded');
  await expect(page.getByTestId('documents-count')).toContainText('1 of 5 uploaded');
  await next(page);

  await expect(page.getByRole('heading', { name: 'Review and submit', level: 2 })).toBeVisible();
  await expect(page.getByTestId('review-licence-number')).toHaveText(/^CN-\d{7}$/);
  await expect(page.getByTestId('next')).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('checkbox', { name: /Key Facts Statement \(KFS\)/ }).check();
  await page.getByRole('checkbox', { name: /I declare that the information/ }).check();
  await next(page);

  await expect(page.getByTestId('submit-failure')).toContainText("We couldn't submit your application right now.");
  await page.getByTestId('submit-failure').getByRole('button', { name: 'Retry' }).click();

  await expect(page.getByRole('heading', { name: 'Application submitted' })).toBeVisible();
  const reference = (await page.getByTestId('submitted-reference').locator('strong').textContent())?.trim() ?? '';
  expect(reference).toMatch(/^CAO-\d{4}-\d{6}$/);

  await page.getByRole('link', { name: 'Back to dashboard' }).click();
  const row = page.getByRole('row', { name: new RegExp(reference) });
  await expect(row).toContainText('Playwright Trading LLC');
  await expect(row).toContainText('Submitted');
});
