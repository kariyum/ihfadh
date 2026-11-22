import { browser } from '$app/env';
import type { Ayah } from '#lib/quran/types.js';

export const PAGE_COUNT = 604;
const STORAGE_KEY = 'ayah-state';

export type StoredPlayback = {
	currentAyah: Ayah;
	startAyah: Ayah | null;
	endAyah: Ayah | null;
};

type StoredAppState = {
	lastPage: number;
	playback: StoredPlayback | null;
	markedStartAyah: Ayah | null;
};

const defaults: StoredAppState = {
	lastPage: 1,
	playback: null,
	markedStartAyah: null
};

function isAyahLike(value: unknown): value is Ayah {
	if (!value || typeof value !== 'object') return false;
	const candidate = value as Record<string, unknown>;
	return (
		typeof candidate.surahIndex === 'number' &&
		Number.isInteger(candidate.surahIndex) &&
		candidate.surahIndex >= 1 &&
		typeof candidate.index === 'number' &&
		Number.isInteger(candidate.index) &&
		candidate.index >= 1
	);
}

function parseAyah(value: unknown): Ayah | null {
	if (!isAyahLike(value)) return null;
	return { surahIndex: value.surahIndex, index: value.index };
}

function parsePlayback(value: unknown): StoredPlayback | null {
	if (!value || typeof value !== 'object') return null;
	const candidate = value as Record<string, unknown>;
	const currentAyah = parseAyah(candidate.currentAyah);
	if (!currentAyah) return null;
	return {
		currentAyah,
		startAyah: parseAyah(candidate.startAyah),
		endAyah: parseAyah(candidate.endAyah)
	};
}

export function clampPage(page: number): number {
	if (!Number.isFinite(page)) return defaults.lastPage;
	return Math.min(PAGE_COUNT, Math.max(1, Math.trunc(page)));
}

function load(): StoredAppState {
	if (!browser) return { ...defaults };
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return { ...defaults };
		const parsed = JSON.parse(raw) as Record<string, unknown>;
		return {
			lastPage: typeof parsed.lastPage === 'number' ? clampPage(parsed.lastPage) : defaults.lastPage,
			playback: parsePlayback(parsed.playback),
			markedStartAyah: parseAyah(parsed.markedStartAyah)
		};
	} catch {
		return { ...defaults };
	}
}

class AppState {
	#state = $state<StoredAppState>(load());

	get lastPage() {
		return this.#state.lastPage;
	}

	get playback() {
		return this.#state.playback;
	}

	get markedStartAyah() {
		return this.#state.markedStartAyah;
	}

	setLastPage(page: number) {
		const clamped = clampPage(page);
		if (this.#state.lastPage === clamped) return;
		this.#state.lastPage = clamped;
		this.#save();
	}

	setPlayback(playback: StoredPlayback | null) {
		this.#state.playback = playback;
		this.#save();
	}

	setMarkedStartAyah(ayah: Ayah | null) {
		this.#state.markedStartAyah = ayah ? { surahIndex: ayah.surahIndex, index: ayah.index } : null;
		this.#save();
	}

	#save() {
		if (!browser) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.#state));
		} catch {
			// Ignore storage quota or privacy mode errors
		}
	}
}

export const appState = new AppState();
