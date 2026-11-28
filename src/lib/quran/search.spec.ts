import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import pageStartsData from './page-starts.json';
import { QuranIndexKeeper } from './quran';
import { buildSearchIndex, normalizeArabic, searchSurahs, searchVerses } from './search';
import surahsData from './surah.json';
import type { PageStart, Surah } from './types';

const keeper = new QuranIndexKeeper(surahsData, pageStartsData as PageStart[]);
const quranJson = JSON.parse(
	readFileSync(join(process.cwd(), 'static', 'data', 'quran.json'), 'utf8')
) as { surahs: Surah[] };
const searchIndex = buildSearchIndex(quranJson.surahs, (ayah) => keeper.pageForAyah(ayah));

describe('normalizeArabic', () => {
	it('strips diacritics and normalizes Uthmani letters to standard Arabic', () => {
		expect(normalizeArabic('بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ')).toBe(
			'بسم الله الرحمن الرحيم'
		);
		expect(normalizeArabic('ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ')).toBe('الحمد لله رب العالمين');
		expect(normalizeArabic('ذَٰلِكَ ٱلْكِتَـٰبُ لَا رَيْبَ ۛ فِيهِ ۛ')).toBe(
			'ذلك الكتاب لا ريب فيه'
		);
		expect(normalizeArabic('وَيُقِيمُونَ ٱلصَّلَوٰةَ')).toBe('ويقيمون الصلاه');
		expect(normalizeArabic('إِبْرَٰهِـۧمَ')).toBe('ابراهيم');
	});
});

describe('searchVerses', () => {
	it('finds Ayat al-Kursi by typing part of the verse without diacritics', () => {
		const result = searchVerses(searchIndex, 'الله لا اله الا هو الحي القيوم');
		expect(result.matches.length).toBeGreaterThanOrEqual(1);
		expect(
			result.matches.some((m) => m.surahNumber === 2 && m.ayahNumber === 255 && m.pageNumber === 42)
		).toBe(true);
	});

	it('finds mixed dagger-alif queries like ذلك الكتاب', () => {
		const result = searchVerses(searchIndex, 'ذلك الكتاب لا ريب فيه');
		expect(result.matches).toHaveLength(1);
		expect(result.matches[0]).toMatchObject({
			surahNumber: 2,
			ayahNumber: 2,
			pageNumber: 2
		});
	});

	it('finds Surah Al-Ikhlas by typing part of the surah', () => {
		const result = searchVerses(searchIndex, 'قل هو الله احد');
		expect(result.matches).toHaveLength(1);
		expect(result.matches[0]).toMatchObject({
			surahNumber: 112,
			ayahNumber: 1,
			pageNumber: 604
		});
	});

	it('finds vocative phrases typed with a space after يا', () => {
		const result = searchVerses(searchIndex, 'يا ايها الناس اعبدوا ربكم');
		expect(result.matches).toHaveLength(1);
		expect(result.matches[0]).toMatchObject({
			surahNumber: 2,
			ayahNumber: 21
		});
	});

	it('caps returned matches while reporting total count', () => {
		const result = searchVerses(searchIndex, 'الله', 10);
		expect(result.matches).toHaveLength(10);
		expect(result.total).toBeGreaterThan(100);
	});

	it('returns empty results for queries shorter than 2 characters', () => {
		expect(searchVerses(searchIndex, 'ا')).toEqual({ matches: [], total: 0 });
		expect(searchVerses(searchIndex, '   ')).toEqual({ matches: [], total: 0 });
	});
});

describe('searchSurahs', () => {
	it('matches surahs by Arabic name without hamza, English name, or number', () => {
		expect(searchSurahs(surahsData, 'الفاتحة').map((s) => s.number)).toContain(1);
		expect(searchSurahs(surahsData, 'ال عمران').map((s) => s.number)).toContain(3);
		expect(searchSurahs(surahsData, 'baqara').map((s) => s.number)).toContain(2);
		expect(searchSurahs(surahsData, '114').map((s) => s.number)).toContain(114);
	});
});
