import type { Ayah, PageStart, SurahIndex } from './types';

function compareAyah(aSurah: number, aAyah: number, bSurah: number, bAyah: number): number {
	if (aSurah !== bSurah) return aSurah - bSurah;
	return aAyah - bAyah;
}

export class QuranIndexKeeper {
	#surahCount: number;
	#surahs: SurahIndex[];
	#ayahCounts: number[];
	#pageStarts: PageStart[];

	constructor(surahIndexes: SurahIndex[], pageStarts: PageStart[] = []) {
		this.#surahs = surahIndexes.toSorted((a, b) => a.number - b.number);
		this.#surahCount = this.#surahs.length;
		this.#ayahCounts = this.#surahs.map((surahIndex) => surahIndex.ayahCount);
		this.#pageStarts = pageStarts;
	}

	getSurah(surahIndex: number): SurahIndex | undefined {
		return this.#surahs[surahIndex - 1];
	}

	surahForPage(pageNumber: number): SurahIndex | undefined {
		const entry = this.#pageStarts[pageNumber - 1];
		if (!entry) return undefined;
		return this.getSurah(entry[0]);
	}

	pageForAyah(ayah: Ayah): number {
		if (this.#pageStarts.length === 0) {
			return this.getSurah(ayah.surahIndex)?.pageNumber ?? 1;
		}
		let lo = 0;
		let hi = this.#pageStarts.length - 1;
		let result = 0;
		while (lo <= hi) {
			const mid = (lo + hi) >>> 1;
			const [startSurah, startAyah] = this.#pageStarts[mid];
			if (compareAyah(startSurah, startAyah, ayah.surahIndex, ayah.index) <= 0) {
				result = mid;
				lo = mid + 1;
			} else {
				hi = mid - 1;
			}
		}
		return result + 1;
	}

	firstAyahOfSurah(surahIndex: number): Ayah {
		return { surahIndex, index: 1 };
	}

	lastAyahOfSurah(surahIndex: number): Ayah {
		return { surahIndex, index: this.#ayahCounts[surahIndex - 1] };
	}

	isValidAyah(ayah: Ayah): boolean {
		return (
			Number.isInteger(ayah.surahIndex) &&
			ayah.surahIndex >= 1 &&
			ayah.surahIndex <= this.#surahCount &&
			Number.isInteger(ayah.index) &&
			ayah.index >= 1 &&
			ayah.index <= this.#ayahCounts[ayah.surahIndex - 1]
		);
	}

	next(ayahIndex: Ayah): Ayah | null {
		const atEndOfSurah = ayahIndex.index == this.#ayahCounts[ayahIndex.surahIndex - 1];
		if (!atEndOfSurah) {
			return {
				index: ayahIndex.index + 1,
				surahIndex: ayahIndex.surahIndex
			};
		} else if (ayahIndex.surahIndex < this.#surahCount) {
			return {
				index: 1,
				surahIndex: ayahIndex.surahIndex + 1
			};
		}
		return null;
	}

	previous(ayahIndex: Ayah): Ayah | null {
		const atStartOfSurah = ayahIndex.index == 1;
		if (!atStartOfSurah) {
			return {
				index: ayahIndex.index - 1,
				surahIndex: ayahIndex.surahIndex
			};
		} else if (ayahIndex.surahIndex > 1) {
			const previousSurah = ayahIndex.surahIndex - 1;
			return {
				index: this.#ayahCounts[previousSurah - 1],
				surahIndex: previousSurah
			};
		}
		return null;
	}
}
