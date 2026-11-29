import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BookmarksRepository, FavoritesRepository, deleteDatabase } from './index.ts';

describe('IndexedDB repositories', () => {
	let dbName: string;
	let favorites: FavoritesRepository;
	let bookmarks: BookmarksRepository;

	beforeEach(() => {
		dbName = `ayah-test-${crypto.randomUUID()}`;
		favorites = new FavoritesRepository(dbName);
		bookmarks = new BookmarksRepository(dbName);
	});

	afterEach(async () => {
		await deleteDatabase(dbName);
	});

	describe('FavoritesRepository', () => {
		it('returns an empty list when no favorites exist', async () => {
			expect(await favorites.getAll()).toEqual([]);
		});

		it('inserts and fetches all favorites', async () => {
			const first = await favorites.insert({ surahIndex: 1, index: 1 });
			const second = await favorites.insert({ surahIndex: 2, index: 255 });

			expect(first.surahIndex).toBe(1);
			expect(first.index).toBe(1);
			expect(typeof first.createdAt).toBe('number');

			const all = await favorites.getAll();
			expect(all).toEqual([first, second]);
		});

		it('upserts without duplicating when inserting the same ayah twice', async () => {
			await favorites.insert({ surahIndex: 18, index: 10 });
			const updated = await favorites.insert({ surahIndex: 18, index: 10 });

			const all = await favorites.getAll();
			expect(all).toHaveLength(1);
			expect(all[0]).toEqual(updated);
		});

		it('deletes a specific favorite without affecting others', async () => {
			const keep = await favorites.insert({ surahIndex: 1, index: 1 });
			await favorites.insert({ surahIndex: 2, index: 255 });

			await favorites.delete({ surahIndex: 2, index: 255 });

			expect(await favorites.getAll()).toEqual([keep]);
		});

		it('resolves cleanly when deleting a non-existent favorite', async () => {
			await favorites.delete({ surahIndex: 114, index: 6 });

			expect(await favorites.getAll()).toEqual([]);
		});

		it('fetches a single favorite by ayah or returns undefined', async () => {
			const ayah = { surahIndex: 1, index: 7 };
			expect(await favorites.get(ayah)).toBeUndefined();

			const inserted = await favorites.insert(ayah);
			expect(await favorites.get(ayah)).toEqual(inserted);
		});
	});

	describe('BookmarksRepository', () => {
		it('returns an empty list when no bookmarks exist', async () => {
			expect(await bookmarks.getAll()).toEqual([]);
		});

		it('inserts and fetches all bookmarks', async () => {
			const first = await bookmarks.insert({ surahIndex: 2, index: 1 });
			const second = await bookmarks.insert({ surahIndex: 36, index: 1 });

			const all = await bookmarks.getAll();
			expect(all).toEqual([first, second]);
		});

		it('upserts without duplicating when inserting the same ayah twice', async () => {
			await bookmarks.insert({ surahIndex: 55, index: 13 });
			const updated = await bookmarks.insert({ surahIndex: 55, index: 13 });

			const all = await bookmarks.getAll();
			expect(all).toHaveLength(1);
			expect(all[0]).toEqual(updated);
		});

		it('deletes a specific bookmark without affecting others', async () => {
			const keep = await bookmarks.insert({ surahIndex: 3, index: 8 });
			await bookmarks.insert({ surahIndex: 112, index: 1 });

			await bookmarks.delete({ surahIndex: 112, index: 1 });

			expect(await bookmarks.getAll()).toEqual([keep]);
		});

		it('fetches a single bookmark by ayah or returns undefined', async () => {
			const ayah = { surahIndex: 36, index: 58 };
			expect(await bookmarks.get(ayah)).toBeUndefined();

			const inserted = await bookmarks.insert(ayah);
			expect(await bookmarks.get(ayah)).toEqual(inserted);
		});
	});

	it('keeps favorites and bookmarks stores isolated', async () => {
		const ayah = { surahIndex: 2, index: 286 };

		const fav = await favorites.insert(ayah);
		const bm = await bookmarks.insert(ayah);

		await favorites.delete(ayah);

		expect(await favorites.getAll()).toEqual([]);
		expect(await bookmarks.getAll()).toEqual([bm]);
		expect(fav.surahIndex).toBe(ayah.surahIndex);
	});
});
