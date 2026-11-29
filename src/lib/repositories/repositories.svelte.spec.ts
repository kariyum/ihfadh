import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
	BookmarksRepository,
	FavoritesRepository,
	SectionsRepository,
	closeDatabase,
	deleteDatabase
} from './index.ts';

describe('IndexedDB repositories', () => {
	let dbName: string;
	let favorites: FavoritesRepository;
	let bookmarks: BookmarksRepository;
	let sections: SectionsRepository;

	beforeEach(() => {
		dbName = `ayah-test-${crypto.randomUUID()}`;
		favorites = new FavoritesRepository(dbName);
		bookmarks = new BookmarksRepository(dbName);
		sections = new SectionsRepository(dbName);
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

	describe('SectionsRepository', () => {
		it('returns an empty list when no sections exist', async () => {
			expect(await sections.getAll()).toEqual([]);
		});

		it('inserts and fetches sections with deterministic id and createdAt', async () => {
			const record = await sections.insert(
				{ surahIndex: 1, index: 1 },
				{ surahIndex: 1, index: 7 }
			);

			expect(record.id).toBe('1:1-1:7');
			expect(record.start).toEqual({ surahIndex: 1, index: 1 });
			expect(record.end).toEqual({ surahIndex: 1, index: 7 });
			expect(typeof record.createdAt).toBe('number');
			expect(await sections.getAll()).toEqual([record]);
		});

		it('normalizes reversed ranges within the same surah and across surahs', async () => {
			const sameSurah = await sections.insert(
				{ surahIndex: 2, index: 5 },
				{ surahIndex: 2, index: 1 }
			);
			expect(sameSurah.id).toBe('2:1-2:5');
			expect(sameSurah.start).toEqual({ surahIndex: 2, index: 1 });
			expect(sameSurah.end).toEqual({ surahIndex: 2, index: 5 });

			const crossSurah = await sections.insert(
				{ surahIndex: 3, index: 2 },
				{ surahIndex: 2, index: 255 }
			);
			expect(crossSurah.id).toBe('2:255-3:2');
			expect(crossSurah.start).toEqual({ surahIndex: 2, index: 255 });
			expect(crossSurah.end).toEqual({ surahIndex: 3, index: 2 });
		});

		it('supports single-ayah sections', async () => {
			const single = await sections.insert(
				{ surahIndex: 2, index: 255 },
				{ surahIndex: 2, index: 255 }
			);
			expect(single.id).toBe('2:255-2:255');
			expect(single.start).toEqual({ surahIndex: 2, index: 255 });
			expect(single.end).toEqual({ surahIndex: 2, index: 255 });
		});

		it('upserts without duplicating when inserting the same range twice (including reversed)', async () => {
			await sections.insert({ surahIndex: 18, index: 1 }, { surahIndex: 18, index: 10 });
			const updated = await sections.insert(
				{ surahIndex: 18, index: 10 },
				{ surahIndex: 18, index: 1 }
			);

			const all = await sections.getAll();
			expect(all).toHaveLength(1);
			expect(all[0]).toEqual(updated);
		});

		it('fetches a single section by id and deletes without affecting others', async () => {
			expect(await sections.get('1:1-1:7')).toBeUndefined();

			const keep = await sections.insert({ surahIndex: 1, index: 1 }, { surahIndex: 1, index: 7 });
			const drop = await sections.insert({ surahIndex: 2, index: 1 }, { surahIndex: 2, index: 5 });

			expect(await sections.get(keep.id)).toEqual(keep);

			await sections.delete(drop.id);
			await sections.delete('99:1-99:8');

			expect(await sections.getAll()).toEqual([keep]);
		});
	});

	it('preserves existing v1 favorites and bookmarks when upgrading to v2', async () => {
		const legacyDbName = `ayah-v1-upgrade-${crypto.randomUUID()}`;
		try {
			await new Promise<void>((resolve, reject) => {
				const req = indexedDB.open(legacyDbName, 1);
				req.onupgradeneeded = () => {
					const db = req.result;
					const favStore = db.createObjectStore('favorites', { keyPath: ['surahIndex', 'index'] });
					favStore.createIndex('createdAt', 'createdAt', { unique: false });
					const bmStore = db.createObjectStore('bookmarks', { keyPath: ['surahIndex', 'index'] });
					bmStore.createIndex('createdAt', 'createdAt', { unique: false });
				};
				req.onsuccess = () => {
					const db = req.result;
					const tx = db.transaction(['favorites', 'bookmarks'], 'readwrite');
					tx.objectStore('favorites').put({ surahIndex: 2, index: 255, createdAt: 1000 });
					tx.objectStore('bookmarks').put({ surahIndex: 18, index: 10, createdAt: 2000 });
					tx.oncomplete = () => {
						db.close();
						resolve();
					};
					tx.onerror = () => reject(tx.error);
				};
				req.onerror = () => reject(req.error);
			});

			const upgradedFavorites = new FavoritesRepository(legacyDbName);
			const upgradedBookmarks = new BookmarksRepository(legacyDbName);
			const upgradedSections = new SectionsRepository(legacyDbName);

			const created = await upgradedSections.insert(
				{ surahIndex: 1, index: 1 },
				{ surahIndex: 1, index: 7 }
			);

			expect(await upgradedFavorites.getAll()).toEqual([
				{ surahIndex: 2, index: 255, createdAt: 1000 }
			]);
			expect(await upgradedBookmarks.getAll()).toEqual([
				{ surahIndex: 18, index: 10, createdAt: 2000 }
			]);
			expect(await upgradedSections.getAll()).toEqual([created]);
		} finally {
			await closeDatabase(legacyDbName);
			await deleteDatabase(legacyDbName);
		}
	});

	it('recovers a v2 database missing the sections store without losing favorites or bookmarks', async () => {
		const partialV2DbName = `ayah-v2-partial-${crypto.randomUUID()}`;
		try {
			await new Promise<void>((resolve, reject) => {
				const req = indexedDB.open(partialV2DbName, 2);
				req.onupgradeneeded = () => {
					const db = req.result;
					const favStore = db.createObjectStore('favorites', { keyPath: ['surahIndex', 'index'] });
					favStore.createIndex('createdAt', 'createdAt', { unique: false });
					const bmStore = db.createObjectStore('bookmarks', { keyPath: ['surahIndex', 'index'] });
					bmStore.createIndex('createdAt', 'createdAt', { unique: false });
				};
				req.onsuccess = () => {
					const db = req.result;
					const tx = db.transaction(['favorites'], 'readwrite');
					tx.objectStore('favorites').put({ surahIndex: 1, index: 1, createdAt: 1234 });
					tx.oncomplete = () => {
						db.close();
						resolve();
					};
					tx.onerror = () => reject(tx.error);
				};
				req.onerror = () => reject(req.error);
			});

			const recoveredFavorites = new FavoritesRepository(partialV2DbName);
			const recoveredSections = new SectionsRepository(partialV2DbName);

			const created = await recoveredSections.insert(
				{ surahIndex: 1, index: 1 },
				{ surahIndex: 1, index: 7 }
			);

			expect(await recoveredFavorites.getAll()).toEqual([
				{ surahIndex: 1, index: 1, createdAt: 1234 }
			]);
			expect(await recoveredSections.getAll()).toEqual([created]);
		} finally {
			await closeDatabase(partialV2DbName);
			await deleteDatabase(partialV2DbName);
		}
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
