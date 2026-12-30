import { page, userEvent } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(),
	replaceState: vi.fn()
}));

import { goto, replaceState } from '$app/navigation';
import NavMenuOverlay from './NavMenuOverlay.svelte';

describe('NavMenuOverlay.svelte', () => {
	afterEach(() => {
		vi.clearAllMocks();
		vi.restoreAllMocks();
	});

	it('renders all destinations and replaces state with each overlay on click', async () => {
		render(NavMenuOverlay, { open: true });
		await tick();

		await expect.element(page.getByRole('heading', { name: 'القائمة' })).toBeInTheDocument();

		const items = [
			{ label: 'ابحث', overlay: 'quranSearch' },
			{ label: 'المقاطع', overlay: 'sections' },
			{ label: 'المفضلة', overlay: 'favorites' },
			{ label: 'العلامات المرجعية', overlay: 'bookmarks' },
			{ label: 'الإعدادات', overlay: 'settings' }
		] as const;

		for (const item of items) {
			await page.getByRole('button', { name: item.label }).click();
			expect(goto).toHaveBeenLastCalledWith('', {
				state: { overlay: item.overlay },
				shallow: true,
				replace: true
			});
		}

		expect(goto).toHaveBeenCalledTimes(items.length);
	});

	it('is inert and aria-hidden when closed and ignores Escape', async () => {
		const backSpy = vi.spyOn(history, 'back').mockImplementation(() => {});

		const { container } = render(NavMenuOverlay, { open: false });
		await tick();

		const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
		expect(dialog).toBeTruthy();
		expect(dialog.getAttribute('aria-hidden')).toBe('true');
		expect(dialog.hasAttribute('inert')).toBe(true);

		dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		expect(backSpy).not.toHaveBeenCalled();
		expect(replaceState).not.toHaveBeenCalled();
	});

	it('focuses the dialog on open and closes via history.back on close button and Escape', async () => {
		const backSpy = vi.spyOn(history, 'back').mockImplementation(() => {});
		vi.spyOn(history, 'length', 'get').mockReturnValue(2);

		const windowKeydown = vi.fn();
		window.addEventListener('keydown', windowKeydown);

		try {
			const { container } = render(NavMenuOverlay, { open: true });
			await tick();

			const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
			await vi.waitFor(() => {
				expect(document.activeElement).toBe(dialog);
			});

			await userEvent.keyboard('{Escape}');
			expect(backSpy).toHaveBeenCalledTimes(1);
			expect(windowKeydown).not.toHaveBeenCalled();

			await page.getByRole('button', { name: 'إغلاق القائمة' }).click();
			expect(backSpy).toHaveBeenCalledTimes(2);
			expect(replaceState).not.toHaveBeenCalled();
		} finally {
			window.removeEventListener('keydown', windowKeydown);
		}
	});

	it('falls back to replaceState when closing with single history entry', async () => {
		const backSpy = vi.spyOn(history, 'back').mockImplementation(() => {});
		vi.spyOn(history, 'length', 'get').mockReturnValue(1);

		render(NavMenuOverlay, { open: true });
		await tick();

		await page.getByRole('button', { name: 'إغلاق القائمة' }).click();

		expect(backSpy).not.toHaveBeenCalled();
		expect(replaceState).toHaveBeenCalledWith('', {});
	});
});
