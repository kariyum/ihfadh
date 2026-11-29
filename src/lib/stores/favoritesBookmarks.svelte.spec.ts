import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
	BookmarksRepository,
	FavoritesRepository,
	deleteDatabase
} from '#lib/repositories/index.ts';
import { BookmarksStore } from './bookmarks.svelte.ts';
import { FavoritesStore } from './favorites.svelte.ts';

describe('FavoritesStore and BookmarksStore', () => {
	let dbName: string;
	let favoritesRepo: FavoritesRepository;
	let bookmarksRepo: BookmarksRepository;

	beforeEach(() => {
		dbName = `ayah-store-test-${crypto.randomUUID()}`;
		favoritesRepo = new FavoritesRepository(dbName);
		bookmarksRepo = new BookmarksRepository(dbName);
	});

	afterEach(async () => {
		await deleteDatabase(dbName);
	});

	it('loads existing favorites into memory and toggles them synchronously via has()', async () => {
		const ayah = { surahIndex: 2, index: 255 };
		await favoritesRepo.insert(ayah);

		const store = new FavoritesStore(favoritesRepo, false);
		expect(store.loaded).toBe(false);
		expect(store.has(ayah)).toBe(false);

		await store.load();
		expect(store.loaded).toBe(true);
		expect(store.has(ayah)).toBe(true);
		expect(store.items).toHaveLength(1);

		expect(await store.toggle(ayah)).toBe(false);
		expect(store.has(ayah)).toBe(false);
		expect(await favoritesRepo.getAll()).toEqual([]);

		expect(await store.toggle(ayah)).toBe(true);
		expect(store.has(ayah)).toBe(true);
		expect(await favoritesRepo.getAll()).toHaveLength(1);
	});

	it('loads existing bookmarks into memory and persists toggles', async () => {
		const ayah = { surahIndex: 18, index: 10 };
		const store = new BookmarksStore(bookmarksRepo, false);
		await store.load();

		expect(store.has(ayah)).toBe(false);
		expect(await store.toggle(ayah)).toBe(true);
		expect(store.has(ayah)).toBe(true);

		const reloaded = new BookmarksStore(bookmarksRepo, false);
		await reloaded.load();
		expect(reloaded.has(ayah)).toBe(true);
		expect(reloaded.items).toHaveLength(1);
	});
});
