import { page, userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(),
	replaceState: vi.fn()
}));

import { goto, replaceState } from '$app/navigation';
import { player } from '#lib/quran/data.ts';
import { sections } from '#lib/stores/sections.svelte.ts';
import SectionsOverlay from './SectionsOverlay.svelte';

async function openContextMenuOn(label: string) {
	const target = page.getByText(label).element();
	const rect = target.getBoundingClientRect();
	target.dispatchEvent(
		new MouseEvent('contextmenu', {
			bubbles: true,
			cancelable: true,
			clientX: rect.left + rect.width / 2,
			clientY: rect.top + rect.height / 2
		})
	);
	await tick();
}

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
		vi.clearAllMocks();
		vi.restoreAllMocks();
	});

	it('shows the empty message when no sections are saved', async () => {
		render(SectionsOverlay, { open: true });

		await expect.element(page.getByText('لا توجد مقاطع محفوظة')).toBeInTheDocument();
	});

	it('formats single-ayah, same-surah, and cross-surah sections and supports play & delete via context menu', async () => {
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

		// Action buttons should not be shown inline before opening the context menu
		const menu = page.getByRole('menu', { includeHidden: true });
		await expect.element(menu).toHaveAttribute('aria-hidden', 'true');

		await openContextMenuOn('البقرة ٢٥٥');
		await expect.element(menu).toHaveAttribute('aria-hidden', 'false');

		await page.getByRole('menuitem', { name: 'تشغيل المقطع' }).click();
		expect(playSpy).toHaveBeenCalledTimes(1);
		expect(playSpy).toHaveBeenCalledWith(
			{ surahIndex: 2, index: 255 },
			{ surahIndex: 2, index: 255 }
		);
		expect(goto).toHaveBeenCalledTimes(1);
		await expect.element(menu).toHaveAttribute('aria-hidden', 'true');

		const beforeCount = sections.items.length;
		await openContextMenuOn('الفاتحة ١–٧');
		await page.getByRole('menuitem', { name: 'حذف المقطع' }).click();

		await vi.waitFor(() => {
			expect(sections.items).toHaveLength(beforeCount - 1);
		});
		await expect.element(menu).toHaveAttribute('aria-hidden', 'true');
	});

	it('closes only the context menu on Escape before closing the overlay', async () => {
		const backSpy = vi.spyOn(history, 'back').mockImplementation(() => {});
		vi.spyOn(history, 'length', 'get').mockReturnValue(2);

		await sections.add({ surahIndex: 1, index: 1 }, { surahIndex: 1, index: 7 });

		render(SectionsOverlay, { open: true });
		await tick();

		const menu = page.getByRole('menu', { includeHidden: true });
		await openContextMenuOn('الفاتحة ١–٧');
		await expect.element(menu).toHaveAttribute('aria-hidden', 'false');

		await userEvent.keyboard('{Escape}');
		await expect.element(menu).toHaveAttribute('aria-hidden', 'true');
		expect(backSpy).not.toHaveBeenCalled();
		expect(replaceState).not.toHaveBeenCalled();

		await userEvent.keyboard('{Escape}');
		expect(backSpy).toHaveBeenCalledTimes(1);
	});

	it('dismisses the context menu on outside pointerdown', async () => {
		await sections.add({ surahIndex: 1, index: 1 }, { surahIndex: 1, index: 7 });

		render(SectionsOverlay, { open: true });
		await tick();

		const menu = page.getByRole('menu', { includeHidden: true });
		await openContextMenuOn('الفاتحة ١–٧');
		await expect.element(menu).toHaveAttribute('aria-hidden', 'false');

		const heading = page.getByRole('heading', { name: 'المقاطع' }).element();
		heading.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
		await tick();

		await expect.element(menu).toHaveAttribute('aria-hidden', 'true');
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
