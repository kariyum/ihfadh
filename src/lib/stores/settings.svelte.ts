import { browser } from '$app/env';
import { getReciter } from '#lib/quran/reciters.js';
import type { ReciterId } from '#lib/quran/types.js';

const STORAGE_KEY = 'ayah-settings';

export type Theme = 'system' | 'light' | 'dark';

type StoredSettings = {
	reciterId: ReciterId;
	autoContinue: boolean;
	loopDelay: number; // seconds between replays
	keepScreenAwake: boolean;
	autoPageTurn: boolean;
	theme: Theme;
};

const defaults: StoredSettings = {
	reciterId: 'sudais',
	autoContinue: true,
	loopDelay: 0,
	keepScreenAwake: true,
	autoPageTurn: true,
	theme: 'system'
};

function isTheme(value: unknown): value is Theme {
	return value === 'system' || value === 'light' || value === 'dark';
}

function load(): StoredSettings {
	if (!browser) return defaults;
	try {
		const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<StoredSettings>;
		return {
			...defaults,
			...parsed,
			theme: isTheme(parsed.theme) ? parsed.theme : defaults.theme
		};
	} catch {
		return defaults;
	}
}

class Settings {
	#state = $state(load());

	get reciterId() {
		return this.#state.reciterId;
	}

	get reciter() {
		return getReciter(this.#state.reciterId);
	}

	get autoContinue() {
		return this.#state.autoContinue;
	}

	get loopDelay() {
		return this.#state.loopDelay;
	}

	get keepScreenAwake() {
		return this.#state.keepScreenAwake;
	}

	get autoPageTurn() {
		return this.#state.autoPageTurn;
	}

	get theme() {
		return this.#state.theme;
	}

	setTheme(theme: Theme) {
		this.#state.theme = theme;
		this.#save();
	}

	setLoopDelay(seconds: number) {
		this.#state.loopDelay = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
		this.#save();
	}

	setKeepScreenAwake(value: boolean) {
		this.#state.keepScreenAwake = value;
		this.#save();
	}

	setAutoPageTurn(value: boolean) {
		this.#state.autoPageTurn = value;
		this.#save();
	}

	setReciter(id: ReciterId) {
		this.#state.reciterId = id;
		this.#save();
	}

	setAutoContinue(value: boolean) {
		this.#state.autoContinue = value;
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

export const settings = new Settings();
