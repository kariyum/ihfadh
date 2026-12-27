import { page } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(),
	replaceState: vi.fn()
}));

import { goto } from '$app/navigation';
import { player } from '#lib/quran/data.ts';
import { sections } from '#lib/stores/sections.svelte.ts';
import SectionsOverlay from './SectionsOverlay.svelte';

describe('SectionsOverlay.svelte', () => {
	beforeEach(async () => {
		await sections.load();
		for (const item of sections.items) {
			await sections.remove(item.id);
		}
	});

	afterEach(async () => {
		for (const item of sections.items) {
			await sections.remove(item.id);
		}
		vi.restoreAllMocks();
	});

	it('shows the empty message when no sections are saved', async () => {
		render(SectionsOverlay, { open: true });

		await expect.element(page.getByText('لا توجد مقاطع محفوظة')).toBeInTheDocument();
	});

	it('formats single-ayah, same-surah, and cross-surah sections and supports play & delete', async () => {
		const playSpy = vi.spyOn(player, 'play').mockResolvedValue();

		await sections.add({ surahIndex: 2, index: 255 }, { surahIndex: 2, index: 255 });
		await sections.add({ surahIndex: 1, index: 1 }, { surahIndex: 1, index: 7 });
		await sections.add({ surahIndex: 1, index: 1 }, { surahIndex: 2, index: 5 });

		render(SectionsOverlay, { open: true });
		await tick();

		await expect.element(page.getByText('البقرة ٢٥٥')).toBeInTheDocument();
		await expect.element(page.getByText('ص ٤٢')).toBeInTheDocument();

		await expect.element(page.getByText('الفاتحة ١–٧')).toBeInTheDocument();
		await expect.element(page.getByText('ص ١', { exact: true })).toBeInTheDocument();

		await expect.element(page.getByText('الفاتحة ١ – البقرة ٥')).toBeInTheDocument();
		await expect.element(page.getByText('ص ١–٢')).toBeInTheDocument();

		const playButtons = page.getByRole('button', { name: 'تشغيل المقطع' });
		await playButtons.first().click();

		expect(playSpy).toHaveBeenCalledTimes(1);
		expect(goto).toHaveBeenCalledTimes(1);

		const deleteButtons = page.getByRole('button', { name: 'حذف المقطع' });
		const beforeCount = sections.items.length;
		await deleteButtons.first().click();

		await vi.waitFor(() => {
			expect(sections.items).toHaveLength(beforeCount - 1);
		});
	});

	it('loads and highlights a section without playing when clicking the section link', async () => {
		const loadSpy = vi.spyOn(player, 'load').mockResolvedValue();
		const playSpy = vi.spyOn(player, 'play').mockResolvedValue();

		await sections.add({ surahIndex: 1, index: 1 }, { surahIndex: 1, index: 7 });

		render(SectionsOverlay, { open: true });
		await tick();

		await page.getByText('الفاتحة ١–٧').click();

		expect(loadSpy).toHaveBeenCalledWith({ surahIndex: 1, index: 1 }, { surahIndex: 1, index: 7 });
		expect(playSpy).not.toHaveBeenCalled();
	});
});
