import { page, userEvent } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(),
	replaceState: vi.fn()
}));

import { ayahMenuState } from '#lib/stores/ayahmenu.svelte.ts';
import AyahMenu from './AyahMenu.svelte';

describe('AyahMenu', () => {
	afterEach(() => {
		ayahMenuState.hide();
		vi.restoreAllMocks();
	});

	it('renders thumb-friendly touch targets (>= 44px)', async () => {
		ayahMenuState.select({ surahIndex: 1, index: 1 });
		ayahMenuState.showNear(200, 300);

		const { container } = render(AyahMenu);
		await tick();

		const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
		expect(buttons.length).toBe(5);

		for (const btn of buttons) {
			const rect = btn.getBoundingClientRect();
			expect(rect.height).toBeGreaterThanOrEqual(44);
			expect(rect.width).toBeGreaterThanOrEqual(44);
		}
	});

	it('places the menu above by default, flips below near the top, and clamps within viewport edges', async () => {
		const { container } = render(AyahMenu);
		const menu = container.querySelector<HTMLElement>('[data-ayah-menu]')!;

		ayahMenuState.select({ surahIndex: 1, index: 2 });

		// Center of viewport: opens above anchor
		const midX = Math.round(window.innerWidth / 2);
		const midY = Math.round(window.innerHeight / 2);
		ayahMenuState.showNear(midX, midY);
		await tick();

		expect(menu.dataset.placement).toBe('above');
		let rect = menu.getBoundingClientRect();
		expect(rect.bottom).toBeLessThanOrEqual(midY);
		expect(rect.left).toBeGreaterThanOrEqual(12);
		expect(rect.right).toBeLessThanOrEqual(window.innerWidth - 12);

		// Near top-left corner: flips below and clamps horizontally
		ayahMenuState.showNear(5, 20);
		await tick();

		expect(menu.dataset.placement).toBe('below');
		rect = menu.getBoundingClientRect();
		expect(rect.left).toBeGreaterThanOrEqual(12);
		expect(rect.top).toBeGreaterThanOrEqual(20);

		// Near bottom-right corner: clamps within right and bottom safe margins
		ayahMenuState.showNear(window.innerWidth - 5, window.innerHeight - 5);
		await tick();

		rect = menu.getBoundingClientRect();
		expect(rect.right).toBeLessThanOrEqual(window.innerWidth - 12);
		expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight - 12);
	});

	it('closes on Escape key', async () => {
		render(AyahMenu);
		ayahMenuState.select({ surahIndex: 1, index: 1 });
		ayahMenuState.showNear(200, 300);
		await tick();

		await expect.element(page.getByRole('menu')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await tick();

		expect(ayahMenuState.shown).toBe(false);
	});
});
