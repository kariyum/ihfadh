import { describe, expect, it } from 'vitest';
import pageStartsData from './page-starts.json';
import { QuranIndexKeeper } from './quran';
import surahsData from './surah.json';
import type { PageStart } from './types';

const keeper = new QuranIndexKeeper(surahsData, pageStartsData as PageStart[]);

describe('QuranIndexKeeper.pageForAyah', () => {
	it('maps first and last ayahs of the Quran to pages 1 and 604', () => {
		expect(keeper.pageForAyah({ surahIndex: 1, index: 1 })).toBe(1);
		expect(keeper.pageForAyah({ surahIndex: 1, index: 7 })).toBe(1);
		expect(keeper.pageForAyah({ surahIndex: 114, index: 6 })).toBe(604);
	});

	it('maps page boundaries accurately', () => {
		expect(keeper.pageForAyah({ surahIndex: 2, index: 1 })).toBe(2);
		expect(keeper.pageForAyah({ surahIndex: 2, index: 5 })).toBe(2);
		expect(keeper.pageForAyah({ surahIndex: 2, index: 6 })).toBe(3);
	});

	it('maps multiple surahs sharing the last page to page 604', () => {
		expect(keeper.pageForAyah({ surahIndex: 112, index: 1 })).toBe(604);
		expect(keeper.pageForAyah({ surahIndex: 113, index: 5 })).toBe(604);
		expect(keeper.pageForAyah({ surahIndex: 114, index: 1 })).toBe(604);
	});
});
