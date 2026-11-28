import type { Ayah, Surah, SurahIndex } from './types';

// Words where Uthmani script uses a superscript alif (dagger alif \u0670)
// that is omitted in standard modern Arabic (Imla'i) spelling.
const OMITTED_DAGGER_ALIF_WORDS = new Set([
	'الله',
	'لله',
	'بالله',
	'تالله',
	'والله',
	'فالله',
	'الرحمن',
	'والرحمن',
	'بالرحمن',
	'للرحمن',
	'اله',
	'الها',
	'الهك',
	'الهكم',
	'الهنا',
	'الهه',
	'الههم',
	'الاله',
	'هذا',
	'بهذا',
	'لهذا',
	'فهذا',
	'وهذا',
	'هذه',
	'بهذه',
	'لهذه',
	'فهذه',
	'وهذه',
	'هذان',
	'هذين',
	'هولاء',
	'هؤلاء',
	'وهؤلاء',
	'بهؤلاء',
	'لهؤلاء',
	'هكذا',
	'ذلك',
	'بذلك',
	'لذلك',
	'فذلك',
	'وذلك',
	'كذلك',
	'وكذلك',
	'فكذلك',
	'ذلكم',
	'بذلكم',
	'لذلكم',
	'فذلكم',
	'وذلكم',
	'ذلكما',
	'ذلكن',
	'لكن',
	'ولكن',
	'لكنه',
	'لكنهم',
	'لكنكم',
	'لكنا',
	'اولئك',
	'واولئك',
	'فاولئك',
	'باولئك',
	'لاولئك',
	'اولئكم'
]);

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u06D6-\u06ED\u0610-\u061A]/g;
const WHITESPACE_RE = /\s+/g;

function normalizeWord(word: string, expandDaggerAlif: boolean): string {
	let w = word;

	// Small high yeh in Uthmani (e.g. إِبْرَٰهِـۧمَ -> إبراهيم)
	w = w.replace(/\u0640?\u06E7/g, 'ي');

	// Strip tatweel and standard diacritics/annotation marks (keep \u0670 for now)
	w = w.replace(/\u0640/g, '');
	w = w.replace(ARABIC_DIACRITICS_RE, '');

	// Normalize alef variants (including alef wasla \u0671)
	w = w.replace(/[أإآٱ]/g, 'ا');

	// Uthmani standalone hamza + alef (e.g. ءامنوا -> امنوا)
	w = w.replace(/ءا/g, 'ا');

	// Normalize ta marbuta
	w = w.replace(/ة/g, 'ه');

	if (w.includes('\u0670')) {
		const stripped = w.replace(/\u0670/g, '').replace(/ى/g, 'ي');
		if (!expandDaggerAlif || OMITTED_DAGGER_ALIF_WORDS.has(stripped)) {
			w = stripped;
		} else {
			// ىٰ (alef maksura + dagger alif, e.g. علىٰ -> علي, موسىٰ -> موسي)
			w = w.replace(/ى\u0670/g, 'ي');
			// وٰه -> اه (e.g. الصلوٰة -> الصلاه, الزكوٰة -> الزكاه, الحيوٰة -> الحياه)
			w = w.replace(/و\u0670(?=ه)/g, 'ا');
			// Remaining dagger alifs expand to ا (e.g. العـٰلمين -> العالمين, الكتـٰب -> الكتاب, يـٰٓأيها -> ياايها)
			w = w.replace(/ا\u0670/g, 'ا');
			w = w.replace(/\u0670/g, 'ا');
		}
	}

	// Normalize remaining alef maksura to yeh (e.g. فى -> في)
	w = w.replace(/ى/g, 'ي');

	return w;
}

/**
 * Normalizes Arabic text (both Uthmani Quran text and modern Imla'i user input)
 * into a consistent diacritic-free form for substring search.
 */
export function normalizeArabic(text: string, expandDaggerAlif = true): string {
	const trimmed = text.trim();
	if (!trimmed) return '';
	return trimmed
		.split(WHITESPACE_RE)
		.map((word) => normalizeWord(word, expandDaggerAlif))
		.filter(Boolean)
		.join(' ');
}

export type IndexedVerse = {
	surahNumber: number;
	surahNameArabic: string;
	surahNameEnglish: string;
	ayahNumber: number;
	pageNumber: number;
	text: string;
	normalized: string;
	normalizedStripped: string;
};

export type SearchIndex = {
	verses: IndexedVerse[];
};

export type VerseMatch = {
	surahNumber: number;
	surahNameArabic: string;
	surahNameEnglish: string;
	ayahNumber: number;
	pageNumber: number;
	text: string;
};

export type SurahMatch = SurahIndex;

export type QuranSearchResult = {
	surahs: SurahMatch[];
	verses: VerseMatch[];
	totalVerseMatches: number;
};

export function buildSearchIndex(
	surahs: Surah[],
	pageForAyah: (ayah: Ayah) => number
): SearchIndex {
	const verses: IndexedVerse[] = [];
	for (const surah of surahs) {
		for (let i = 0; i < surah.verses.length; i++) {
			const ayahNumber = i + 1;
			const text = surah.verses[i];
			verses.push({
				surahNumber: surah.number,
				surahNameArabic: surah.arabicName,
				surahNameEnglish: surah.name,
				ayahNumber,
				pageNumber: pageForAyah({ surahIndex: surah.number, index: ayahNumber }),
				text,
				normalized: normalizeArabic(text, true),
				normalizedStripped: normalizeArabic(text, false)
			});
		}
	}
	return { verses };
}

export function searchSurahs(surahList: SurahIndex[], query: string): SurahMatch[] {
	const raw = query.trim();
	if (!raw) return [];
	const lower = raw.toLowerCase();
	const normQuery = normalizeArabic(raw, true);

	return surahList.filter((s) => {
		if (String(s.number) === lower) return true;
		if (s.nameEnglish && s.nameEnglish.toLowerCase().includes(lower)) return true;
		if (normQuery && normalizeArabic(s.nameArabic, true).includes(normQuery)) return true;
		return false;
	});
}

export function searchVerses(
	index: SearchIndex,
	query: string,
	limit = 50
): { matches: VerseMatch[]; total: number } {
	const normQuery = normalizeArabic(query, true);
	if (normQuery.length < 2) {
		return { matches: [], total: 0 };
	}

	// Also handle vocative "يا " typed with a space when Uthmani joins it (e.g. "يا ايها" -> "ياايها")
	const joinedVocative = normQuery.includes('يا ') ? normQuery.replace(/يا /g, 'يا') : null;

	const matches: VerseMatch[] = [];
	let total = 0;

	for (const verse of index.verses) {
		const isMatch =
			verse.normalized.includes(normQuery) ||
			verse.normalizedStripped.includes(normQuery) ||
			(joinedVocative !== null &&
				(verse.normalized.includes(joinedVocative) ||
					verse.normalizedStripped.includes(joinedVocative)));

		if (isMatch) {
			total++;
			if (matches.length < limit) {
				matches.push({
					surahNumber: verse.surahNumber,
					surahNameArabic: verse.surahNameArabic,
					surahNameEnglish: verse.surahNameEnglish,
					ayahNumber: verse.ayahNumber,
					pageNumber: verse.pageNumber,
					text: verse.text
				});
			}
		}
	}

	return { matches, total };
}
