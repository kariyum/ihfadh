import { page, userEvent } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick } from 'svelte';

const mockRouter = vi.hoisted(() => ({
	navigate: (() => {}) as (url: string | URL, opts?: { state?: App.PageState }) => void,
	replace: (() => {}) as (url: string | URL, state: App.PageState) => void,
	reset: () => {}
}));

vi.mock('$app/state', async () => {
	const { SvelteMap } = await import('svelte/reactivity');
	const initialUrl = () => new URL('http://localhost/quran?page=1');
	let currentUrl = initialUrl();
	const store = new SvelteMap<string, unknown>([
		['url', currentUrl],
		['state', {}]
	]);

	mockRouter.navigate = (url, opts) => {
		const nextUrl = String(url) === '' ? currentUrl : new URL(String(url), currentUrl);
		currentUrl = nextUrl;
		store.set('url', nextUrl);
		store.set('state', opts?.state ?? {});
	};
	mockRouter.replace = (url, state) => {
		const nextUrl = String(url) === '' ? currentUrl : new URL(String(url), currentUrl);
		currentUrl = nextUrl;
		store.set('url', nextUrl);
		store.set('state', state);
	};
	mockRouter.reset = () => {
		currentUrl = initialUrl();
		store.set('url', currentUrl);
		store.set('state', {});
	};

	return {
		page: {
			get url() {
				return store.get('url') as URL;
			},
			get state() {
				return store.get('state') as App.PageState;
			}
		}
	};
});

vi.mock('$app/navigation', () => ({
	goto: vi.fn(async (url: string | URL, opts?: { state?: App.PageState }) => {
		await Promise.resolve();
		mockRouter.navigate(url, opts);
	}),
	replaceState: vi.fn((url: string | URL, state: App.PageState) => {
		mockRouter.replace(url, state);
	})
}));

import { goto } from '$app/navigation';
import { player } from '#lib/quran/data.ts';
import { appState } from '#lib/stores/appState.svelte.ts';
import { ayahMenuState } from '#lib/stores/ayahmenu.svelte.ts';
import { sections } from '#lib/stores/sections.svelte.ts';
import QuranReaderPage from '../../routes/quran/+page.svelte';
import AyahMenu from './AyahMenu.svelte';
import QuranPage from './QuranPage.svelte';
import SectionSelectionBanner from './SectionSelectionBanner.svelte';

describe('Section selection flow', () => {
	afterEach(async () => {
		sections.cancelSelection();
		ayahMenuState.hide();
		mockRouter.reset();
		appState.setLastPage(1);
		for (const item of sections.items) {
			await sections.remove(item.id);
		}
		vi.clearAllMocks();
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
		ayahMenuState.showNear(200, 200);
		render(AyahMenu);

		await expect
			.element(page.getByRole('button', { name: 'Mark start ayah' }))
			.not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Mark last ayah' }))
			.not.toBeInTheDocument();

		await page.getByRole('button', { name: 'تحديد مقطع' }).click();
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

	it('keeps section selection in progress when moving to the next page', async () => {
		vi.spyOn(window, 'fetch').mockImplementation(async (input) => {
			const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
			if (url.endsWith('/001.svg')) {
				return new Response(
					'<svg viewBox="0 0 100 100"><path class="ayahPolygon" surah="1" ayah="1" d="M0 0 H50 V50 H0 Z" /></svg>',
					{ status: 200 }
				);
			}
			if (url.endsWith('/002.svg')) {
				return new Response(
					'<svg viewBox="0 0 100 100"><path class="ayahPolygon" surah="2" ayah="1" d="M0 0 H50 V50 H0 Z" /></svg>',
					{ status: 200 }
				);
			}
			return new Response('<svg viewBox="0 0 100 100"></svg>', { status: 200 });
		});

		const host = document.createElement('div');
		host.style.width = '400px';
		host.style.height = '600px';
		document.body.appendChild(host);

		try {
			render(QuranReaderPage, { target: host });
			render(AyahMenu);
			render(SectionSelectionBanner);

			const firstPageAyah = await vi.waitFor(() => {
				const el = host.querySelector<SVGPathElement>('path[surah="1"][ayah="1"]');
				expect(el).toBeTruthy();
				return el!;
			});

			firstPageAyah.dispatchEvent(
				new MouseEvent('contextmenu', {
					bubbles: true,
					cancelable: true,
					clientX: 120,
					clientY: 200
				})
			);
			await tick();

			await page.getByRole('button', { name: 'تحديد مقطع' }).click();
			await tick();

			expect(sections.isSelecting).toBe(true);
			expect(sections.pendingStartAyah).toEqual({ surahIndex: 1, index: 1 });
			await expect.element(page.getByRole('status')).toBeInTheDocument();

			const pageContainers = host.querySelectorAll<HTMLElement>('.page');
			pageContainers[1].scrollIntoView({ behavior: 'instant' });

			await vi.waitFor(() => {
				expect(appState.lastPage).toBe(2);
			});
			await tick();

			expect(sections.isSelecting).toBe(true);
			expect(sections.pendingStartAyah).toEqual({ surahIndex: 1, index: 1 });
			await expect.element(page.getByRole('status')).toBeInTheDocument();
		} finally {
			host.remove();
		}
	});
});
