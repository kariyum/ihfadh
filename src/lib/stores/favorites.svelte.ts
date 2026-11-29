import { browser } from '$app/env';
import type { Ayah } from '#lib/quran/types.ts';
import {
	favoritesRepository,
	type FavoriteRecord,
	type FavoritesRepository
} from '#lib/repositories/index.ts';
import { SvelteMap } from 'svelte/reactivity';

function ayahKey(ayah: Ayah): string {
	return `${ayah.surahIndex}:${ayah.index}`;
}

export class FavoritesStore {
	#repo: FavoritesRepository;
	#items = new SvelteMap<string, FavoriteRecord>();
	#loaded = $state(false);
	#loading: Promise<void> | null = null;

	constructor(repo: FavoritesRepository = favoritesRepository, autoLoad = browser) {
		this.#repo = repo;
		if (autoLoad) {
			void this.load();
		}
	}

	get loaded(): boolean {
		return this.#loaded;
	}

	get items(): FavoriteRecord[] {
		return Array.from(this.#items.values());
	}

	has(ayah: Ayah | null | undefined): boolean {
		if (!ayah) return false;
		return this.#items.has(ayahKey(ayah));
	}

	async load(): Promise<void> {
		if (this.#loading) return this.#loading;

		this.#loading = (async () => {
			try {
				const records = await this.#repo.getAll();
				this.#items.clear();
				for (const record of records) {
					this.#items.set(ayahKey(record), record);
				}
				this.#loaded = true;
			} finally {
				this.#loading = null;
			}
		})();

		return this.#loading;
	}

	async add(ayah: Ayah): Promise<FavoriteRecord> {
		const record = await this.#repo.insert(ayah);
		this.#items.set(ayahKey(record), record);
		return record;
	}

	async remove(ayah: Ayah): Promise<void> {
		await this.#repo.delete(ayah);
		this.#items.delete(ayahKey(ayah));
	}

	async toggle(ayah: Ayah): Promise<boolean> {
		if (this.has(ayah)) {
			await this.remove(ayah);
			return false;
		}
		await this.add(ayah);
		return true;
	}
}

export const favorites = new FavoritesStore();
