import type { Player, PlayerStatus } from './player.svelte.ts';
import type { QuranIndexKeeper } from './quran.ts';
import type { Ayah, Reciter } from './types.ts';

export type MediaSessionArtworkUrls = {
	icon192: string;
	icon512: string;
};

function formatSurahName(keeper: QuranIndexKeeper, surahIndex: number): string {
	const surah = keeper.getSurah(surahIndex);
	if (!surah) return `Surah ${surahIndex}`;
	return surah.nameEnglish ? `${surah.nameEnglish} (${surah.nameArabic})` : surah.nameArabic;
}

export function formatRangeLabel(
	keeper: QuranIndexKeeper,
	startAyah: Ayah | null,
	endAyah: Ayah | null,
	currentAyah: Ayah
): string {
	if (startAyah && endAyah) {
		const startSurah = keeper.getSurah(startAyah.surahIndex);
		const endSurah = keeper.getSurah(endAyah.surahIndex);
		const startName =
			startSurah?.nameEnglish ?? startSurah?.nameArabic ?? `Surah ${startAyah.surahIndex}`;
		const endName = endSurah?.nameEnglish ?? endSurah?.nameArabic ?? `Surah ${endAyah.surahIndex}`;

		if (startAyah.surahIndex === endAyah.surahIndex) {
			if (startSurah && startAyah.index === 1 && endAyah.index === startSurah.ayahCount) {
				return `Loop · ${startName}`;
			}
			if (startAyah.index === endAyah.index) {
				return `Loop · ${startName} ${startAyah.index}`;
			}
			return `Loop · ${startName} ${startAyah.index}–${endAyah.index}`;
		}
		return `Loop · ${startName} ${startAyah.index} – ${endName} ${endAyah.index}`;
	}

	const pageNumber = keeper.pageForAyah(currentAyah);
	return `Ayah · Page ${pageNumber}`;
}

export function registerMediaSessionHandlers(player: Player): () => void {
	if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
		return () => {};
	}

	const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
		['play', () => void player.resume()],
		['pause', () => void player.pause()],
		['stop', () => void player.stop()],
		['previoustrack', () => void player.previous()],
		['nexttrack', () => void player.next()]
	];

	for (const [action, handler] of handlers) {
		try {
			navigator.mediaSession.setActionHandler(action, handler);
		} catch {
			// Action not supported by this browser
		}
	}

	return () => {
		for (const [action] of handlers) {
			try {
				navigator.mediaSession.setActionHandler(action, null);
			} catch {
				// Ignore unsupported actions
			}
		}
	};
}

export function syncMediaSession(
	keeper: QuranIndexKeeper,
	params: {
		currentAyah: Ayah | null;
		startAyah: Ayah | null;
		endAyah: Ayah | null;
		duration: number | null;
		position: number;
		status: PlayerStatus;
		reciter: Reciter;
		artwork: MediaSessionArtworkUrls;
	}
): void {
	if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
		return;
	}

	const { currentAyah, startAyah, endAyah, duration, position, status, reciter, artwork } = params;

	if (!currentAyah || status === 'idle') {
		navigator.mediaSession.playbackState = 'none';
		navigator.mediaSession.metadata = null;
		try {
			navigator.mediaSession.setPositionState?.();
		} catch {
			// Ignore if unsupported
		}
		return;
	}

	navigator.mediaSession.playbackState =
		status === 'playing' || status === 'loading' ? 'playing' : 'paused';

	if (typeof MediaMetadata !== 'undefined') {
		const surahTitle = formatSurahName(keeper, currentAyah.surahIndex);
		navigator.mediaSession.metadata = new MediaMetadata({
			title: `${surahTitle} · Ayah ${currentAyah.index}`,
			artist: reciter.name,
			album: formatRangeLabel(keeper, startAyah, endAyah, currentAyah),
			artwork: [
				{ src: artwork.icon192, sizes: '192x192', type: 'image/png' },
				{ src: artwork.icon512, sizes: '512x512', type: 'image/png' }
			]
		});
	}

	if (duration && Number.isFinite(duration) && duration > 0) {
		try {
			navigator.mediaSession.setPositionState?.({
				duration,
				playbackRate: 1,
				position: Math.min(duration, Math.max(0, position))
			});
		} catch {
			// Ignore if unsupported
		}
	}
}
