import { page, userEvent } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet, tick } from 'svelte';

vi.mock('$app/navigation', () => ({
	goto: vi.fn(),
	replaceState: vi.fn()
}));

import { replaceState } from '$app/navigation';
import Overlay from './Overlay.svelte';

describe('Overlay.svelte', () => {
	afterEach(() => {
		vi.clearAllMocks();
		vi.restoreAllMocks();
	});

	it('renders default title header and children when open', async () => {
		const children = createRawSnippet(() => ({
			render: () => '<p>محتوى تجريبي</p>'
		}));

		render(Overlay, { open: true, title: 'عنوان تجريبي', children });
		await tick();

		await expect.element(page.getByRole('dialog', { name: 'عنوان تجريبي' })).toBeInTheDocument();
		await expect.element(page.getByRole('heading', { name: 'عنوان تجريبي' })).toBeInTheDocument();
		await expect.element(page.getByText('محتوى تجريبي')).toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'إغلاق عنوان تجريبي' }))
			.toBeInTheDocument();
	});

	it('is inert and aria-hidden when closed and ignores Escape', async () => {
		const backSpy = vi.spyOn(history, 'back').mockImplementation(() => {});

		const { container } = render(Overlay, { open: false, title: 'مغلق' });
		await tick();

		const dialog = container.querySelector('[role="dialog"]') as HTMLElement;
		expect(dialog).toBeTruthy();
		expect(dialog.getAttribute('aria-hidden')).toBe('true');
		expect(dialog.hasAttribute('inert')).toBe(true);

		dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		expect(backSpy).not.toHaveBeenCalled();
		expect(replaceState).not.toHaveBeenCalled();
	});

	it('focuses dialog on open and closes via history.back on Escape and close button', async () => {
		const backSpy = vi.spyOn(history, 'back').mockImplementation(() => {});
		vi.spyOn(history, 'length', 'get').mockReturnValue(2);

		const windowKeydown = vi.fn();
		window.addEventListener('keydown', windowKeydown);

		try {
			const { container } = render(Overlay, { open: true, title: 'القائمة' });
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

		render(Overlay, { open: true, title: 'الإعدادات' });
		await tick();

		await page.getByRole('button', { name: 'إغلاق الإعدادات' }).click();

		expect(backSpy).not.toHaveBeenCalled();
		expect(replaceState).toHaveBeenCalledWith('', {});
	});

	it('supports custom header snippet labeled by title and preserves child focus', async () => {
		vi.spyOn(history, 'length', 'get').mockReturnValue(1);
		let customInput: HTMLInputElement | undefined;

		const header = createRawSnippet<[() => void]>((getClose) => ({
			render: () =>
				'<div class="custom-bar"><button type="button" aria-label="إغلاق مخصص">×</button><input type="search" aria-label="حقل البحث" /></div>',
			setup(node) {
				const btn = node.querySelector('button')!;
				customInput = node.querySelector('input') ?? undefined;
				void tick().then(() => customInput?.focus());
				const onClick = () => getClose()();
				btn.addEventListener('click', onClick);
				return () => {
					btn.removeEventListener('click', onClick);
				};
			}
		}));

		render(Overlay, {
			open: true,
			title: 'البحث في السور والآيات',
			header
		});
		await tick();

		await expect
			.element(page.getByRole('dialog', { name: 'البحث في السور والآيات' }))
			.toBeInTheDocument();
		await vi.waitFor(() => {
			expect(customInput).toBeDefined();
			expect(document.activeElement).toBe(customInput);
		});

		await page.getByRole('button', { name: 'إغلاق مخصص' }).click();
		expect(replaceState).toHaveBeenCalledWith('', {});
	});
});
