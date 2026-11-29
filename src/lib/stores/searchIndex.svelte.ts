import { asset } from '$app/paths';
import { quranIndexKeeper } from '#lib/quran/data.ts';
import { toArabicNumeral } from '#lib/quran/format.ts';
import {
	buildSearchIndex,
	searchVerses,
	type IndexedVerse,
	type SearchIndex,
	type VerseMatch
} from '#lib/quran/search.ts';
import type { Ayah, Surah } from '#lib/quran/types.ts';

export type QuranDataLoader = () => Promise<{ surahs: Surah[] }>;

function ayahKey(ayah: Ayah): string {
	return `${ayah.surahIndex}:${ayah.index}`;
}

async function defaultLoadQuranData(): Promise<{ surahs: Surah[] }> {
	const res = await fetch(asset('data/quran.json'));
	if (!res.ok) {
		throw new Error(`تعذر تحميل نص القرآن (${toArabicNumeral(res.status)})`);
	}
	return (await res.json()) as { surahs: Surah[] };
}

export class SearchIndexStore {
	#loadData: QuranDataLoader;
	#pageForAyah: (ayah: Ayah) => number;
	#index = $state.raw<SearchIndex | null>(null);
	#versesByKey = $state.raw<Record<string, IndexedVerse>>({});
	#loading = $state(false);
	#error = $state<string | null>(null);
	#inFlightLoad: Promise<void> | null = null;

	constructor(
		loadData: QuranDataLoader = defaultLoadQuranData,
		pageForAyah: (ayah: Ayah) => number = (ayah) => quranIndexKeeper.pageForAyah(ayah)
	) {
		this.#loadData = loadData;
		this.#pageForAyah = pageForAyah;
	}

	get index(): SearchIndex | null {
		return this.#index;
	}

	get loaded(): boolean {
		return this.#index !== null;
	}

	get loading(): boolean {
		return this.#loading;
	}

	get error(): string | null {
		return this.#error;
	}

	async load(): Promise<void> {
		if (this.#index) return;
		if (this.#inFlightLoad) return this.#inFlightLoad;

		this.#loading = true;
		this.#error = null;
		this.#inFlightLoad = (async () => {
			try {
				const data = await this.#loadData();
				const index = buildSearchIndex(data.surahs, this.#pageForAyah);
				const versesByKey: Record<string, IndexedVerse> = {};
				for (const verse of index.verses) {
					versesByKey[`${verse.surahNumber}:${verse.ayahNumber}`] = verse;
				}
				this.#versesByKey = versesByKey;
				this.#index = index;
			} catch (error) {
				this.#error = error instanceof Error ? error.message : 'تعذر تحميل نص القرآن للبحث.';
			} finally {
				this.#loading = false;
				this.#inFlightLoad = null;
			}
		})();

		return this.#inFlightLoad;
	}

	getVerse(ayah: Ayah | null | undefined): IndexedVerse | undefined {
		if (!ayah) return undefined;
		return this.#versesByKey[ayahKey(ayah)];
	}

	searchVerses(query: string, limit = 50): { matches: VerseMatch[]; total: number } {
		if (!this.#index) return { matches: [], total: 0 };
		return searchVerses(this.#index, query, limit);
	}
}

export const searchIndex = new SearchIndexStore();
