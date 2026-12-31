import { expect, test } from '@playwright/test';

test('keeps section selection in progress when moving to the next page', async ({ page }) => {
	await page.goto('/quran?page=1');

	const firstAyah = page.locator('path.ayahPolygon[surah="1"][ayah="1"]');
	await expect(firstAyah).toBeVisible();

	await firstAyah.click({ button: 'right' });
	await page.getByRole('button', { name: 'تحديد مقطع' }).click();

	const banner = page.getByRole('status');
	await expect(banner).toBeVisible();
	await expect(banner).toContainText('الفاتحة');
	await expect(banner).toContainText('اختر آية النهاية');

	await page
		.locator('.page')
		.nth(1)
		.evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));

	await expect(page).toHaveURL(/page=2/);
	await expect(banner).toBeVisible();
	await expect(banner).toContainText('الفاتحة');
	await expect(banner).toContainText('اختر آية النهاية');
});
