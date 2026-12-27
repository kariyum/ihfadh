import { page, userEvent } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(),
	replaceState: vi.fn()
}));

import { goto } from '$app/navigation';
import { player } from '#lib/quran/data.ts';
import { ayahMenuState } from '#lib/stores/ayahmenu.svelte.ts';
import { sections } from '#lib/stores/sections.svelte.ts';
import AyahMenu from './AyahMenu.svelte';
import QuranPage from './QuranPage.svelte';
import SectionSelectionBanner from './SectionSelectionBanner.svelte';

describe('Section selection flow', () => {
	afterEach(async () => {
		sections.cancelSelection();
		ayahMenuState.hide();
		for (const item of sections.items) {
			await sections.remove(item.id);
		}
		vi.restoreAllMocks();
	});

	it('renders the selection banner while selecting and cancels on button click or Escape', async () => {
		render(SectionSelectionBanner);

		await expect.element(page.getByRole('status')).not.toBeInTheDocument();

		sections.startSelection({ surahIndex: 2, index: 255 });
		await tick();

		const banner = page.getByRole('status');
		await expect.element(banner).toBeInTheDocument();
		await expect.element(banner).toHaveTextContent('البقرة');
		await expect.element(banner).toHaveTextContent('٢٥٥');
		await expect.element(banner).toHaveTextContent('اختر آية النهاية');

		await page.getByRole('button', { name: 'إلغاء' }).click();
		await tick();
		expect(sections.isSelecting).toBe(false);
		await expect.element(page.getByRole('status')).not.toBeInTheDocument();

		sections.startSelection({ surahIndex: 1, index: 1 });
		await tick();
		await expect.element(page.getByRole('status')).toBeInTheDocument();

		await userEvent.keyboard('{Escape}');
		await tick();
		expect(sections.isSelecting).toBe(false);
		await expect.element(page.getByRole('status')).not.toBeInTheDocument();
	});

	it('replaces Mark start/last ayah with Define section in AyahMenu', async () => {
		ayahMenuState.select({ surahIndex: 1, index: 3 });
		ayahMenuState.showAt(200, 200);
		render(AyahMenu);

		await expect
			.element(page.getByRole('button', { name: 'Mark start ayah' }))
			.not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Mark last ayah' }))
			.not.toBeInTheDocument();

		await page.getByRole('button', { name: 'Define section' }).click();
		expect(sections.pendingStartAyah).toEqual({ surahIndex: 1, index: 3 });
		expect(goto).toHaveBeenCalledWith('', { state: { sectionSelection: true }, shallow: true });
		expect(ayahMenuState.shown).toBe(false);
	});

	it('highlights the pending start ayah across mounts and completes selection on ayah click', async () => {
		const playSpy = vi.spyOn(player, 'play').mockResolvedValue();
		sections.startSelection({ surahIndex: 1, index: 1 });

		const svgContent = `
			<svg viewBox="0 0 100 100">
				<path class="ayahPolygon" surah="1" ayah="1" d="M0 0 H50 V50 H0 Z" />
				<path class="ayahPolygon" surah="1" ayah="3" d="M50 0 H100 V50 H50 Z" />
			</svg>
		`;
		const { container } = render(QuranPage, { svgContent, applyResizing: false });
		await tick();

		const startPath = container.querySelector<SVGPathElement>('path[surah="1"][ayah="1"]');
		const endPath = container.querySelector<SVGPathElement>('path[surah="1"][ayah="3"]');
		expect(startPath?.getAttribute('data-section-start')).toBe('true');

		endPath?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		await vi.waitFor(() => {
			expect(playSpy).toHaveBeenCalledWith(
				{ surahIndex: 1, index: 1 },
				{ surahIndex: 1, index: 3 }
			);
		});

		await tick();
		expect(sections.isSelecting).toBe(false);
		expect(startPath?.getAttribute('data-section-start')).toBeNull();
		expect(sections.items.some((item) => item.id === '1:1-1:3')).toBe(true);
	});
});
