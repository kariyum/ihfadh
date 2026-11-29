import { describe, expect, it, vi } from 'vitest';
import type { Surah } from '#lib/quran/types.ts';
import { SearchIndexStore } from './searchIndex.svelte.ts';

const sampleSurahs: Surah[] = [
	{
		number: 1,
		name: 'Al-Fatihah',
		arabicName: 'الفاتحة',
		meaning: 'The Opener',
		revelation: 'makkah',
		verses: ['بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ', 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ']
	},
	{
		number: 112,
		name: 'Al-Ikhlas',
		arabicName: 'الإخلاص',
		meaning: 'The Sincerity',
		revelation: 'makkah',
		verses: ['قُلْ هُوَ ٱللَّهُ أَحَدٌ']
	}
];

describe('SearchIndexStore', () => {
	it('loads the index, looks up verses by Ayah, and searches verses', async () => {
		const loader = vi.fn(async () => ({ surahs: sampleSurahs }));
		const pageForAyah = (ayah: { surahIndex: number; index: number }) =>
			ayah.surahIndex === 1 ? 1 : 604;

		const store = new SearchIndexStore(loader, pageForAyah);

		expect(store.loaded).toBe(false);
		expect(store.loading).toBe(false);
		expect(store.error).toBeNull();
		expect(store.getVerse({ surahIndex: 1, index: 1 })).toBeUndefined();
		expect(store.searchVerses('الحمد')).toEqual({ matches: [], total: 0 });

		await store.load();

		expect(loader).toHaveBeenCalledTimes(1);
		expect(store.loaded).toBe(true);
		expect(store.loading).toBe(false);
		expect(store.error).toBeNull();

		expect(store.getVerse({ surahIndex: 1, index: 2 })).toMatchObject({
			surahNumber: 1,
			surahNameArabic: 'الفاتحة',
			ayahNumber: 2,
			pageNumber: 1,
			text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ'
		});
		expect(store.getVerse({ surahIndex: 112, index: 1 })).toMatchObject({
			surahNumber: 112,
			ayahNumber: 1,
			pageNumber: 604
		});
		expect(store.getVerse(null)).toBeUndefined();
		expect(store.getVerse({ surahIndex: 999, index: 1 })).toBeUndefined();

		const searchResult = store.searchVerses('قل هو الله احد');
		expect(searchResult.total).toBe(1);
		expect(searchResult.matches[0]).toMatchObject({
			surahNumber: 112,
			ayahNumber: 1,
			pageNumber: 604
		});
	});

	it('deduplicates concurrent loads and skips reloading once loaded', async () => {
		let resolveLoad!: (value: { surahs: Surah[] }) => void;
		const loader = vi.fn(
			() =>
				new Promise<{ surahs: Surah[] }>((resolve) => {
					resolveLoad = resolve;
				})
		);

		const store = new SearchIndexStore(loader, () => 1);
		const first = store.load();
		const second = store.load();

		expect(store.loading).toBe(true);
		expect(loader).toHaveBeenCalledTimes(1);

		resolveLoad({ surahs: sampleSurahs });
		await Promise.all([first, second]);

		expect(store.loaded).toBe(true);
		expect(store.loading).toBe(false);

		await store.load();
		expect(loader).toHaveBeenCalledTimes(1);
	});

	it('captures load errors and allows retrying', async () => {
		const loader = vi
			.fn<() => Promise<{ surahs: Surah[] }>>()
			.mockRejectedValueOnce(new Error('Network error'))
			.mockResolvedValueOnce({ surahs: sampleSurahs });

		const store = new SearchIndexStore(loader, () => 1);
		await store.load();

		expect(store.loaded).toBe(false);
		expect(store.loading).toBe(false);
		expect(store.error).toBe('Network error');

		await store.load();

		expect(store.loaded).toBe(true);
		expect(store.error).toBeNull();
		expect(loader).toHaveBeenCalledTimes(2);
	});
});
