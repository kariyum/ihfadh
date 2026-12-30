import { page } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(),
	replaceState: vi.fn()
}));

import { replaceState } from '$app/navigation';
import { searchIndex } from '#lib/stores/searchIndex.svelte.ts';
import QuranSearch from './QuranSearch.svelte';

describe('QuranSearch.svelte', () => {
	afterEach(() => {
		vi.clearAllMocks();
		vi.restoreAllMocks();
	});

	it('focuses the search input on open and closes via replaceState when history has one entry', async () => {
		vi.spyOn(searchIndex, 'load').mockResolvedValue();
		const backSpy = vi.spyOn(history, 'back').mockImplementation(() => {});
		vi.spyOn(history, 'length', 'get').mockReturnValue(1);

		render(QuranSearch, { open: true });
		await tick();

		const input = page.getByRole('searchbox', { name: 'ابحث بجزء من الآية أو اسم السورة' });
		await expect.element(input).toBeInTheDocument();
		await vi.waitFor(() => {
			expect(document.activeElement).toBe(input.element());
		});

		await page.getByRole('button', { name: 'إغلاق البحث' }).click();
		expect(backSpy).not.toHaveBeenCalled();
		expect(replaceState).toHaveBeenCalledWith('', {});
	});
});
