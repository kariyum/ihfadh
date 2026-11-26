import { Player } from './player.svelte.ts';
import pageStartsData from './page-starts.json';
import { QuranIndexKeeper } from './quran.ts';
import surahsData from './surah.json';
import type { PageStart, SurahIndex } from './types';

export const surahs: SurahIndex[] = surahsData;
export const pageStarts: PageStart[] = pageStartsData as PageStart[];
export const quranIndexKeeper = new QuranIndexKeeper(surahs, pageStarts);
export const player = new Player(quranIndexKeeper);
