import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SectionsRepository, deleteDatabase } from '#lib/repositories/index.ts';
import { SectionsStore } from './sections.svelte.ts';

describe('SectionsStore', () => {
	let dbName: string;
	let repo: SectionsRepository;

	beforeEach(() => {
		dbName = `ayah-sections-store-test-${crypto.randomUUID()}`;
		repo = new SectionsRepository(dbName);
	});

	afterEach(async () => {
		await deleteDatabase(dbName);
	});

	it('loads existing sections into memory and marks loaded', async () => {
		const inserted = await repo.insert({ surahIndex: 1, index: 1 }, { surahIndex: 1, index: 7 });

		const store = new SectionsStore(repo, false);
		expect(store.loaded).toBe(false);
		expect(store.items).toEqual([]);

		await store.load();
		expect(store.loaded).toBe(true);
		expect(store.items).toEqual([inserted]);
	});

	it('adds normalized sections, deduplicates identical ranges, and removes by id', async () => {
		const store = new SectionsStore(repo, false);
		await store.load();

		const first = await store.add({ surahIndex: 2, index: 5 }, { surahIndex: 2, index: 1 });
		expect(first.id).toBe('2:1-2:5');
		expect(store.items).toHaveLength(1);

		const updated = await store.add({ surahIndex: 2, index: 1 }, { surahIndex: 2, index: 5 });
		expect(updated.id).toBe('2:1-2:5');
		expect(store.items).toHaveLength(1);
		expect(await repo.getAll()).toHaveLength(1);

		await store.remove(first.id);
		expect(store.items).toEqual([]);
		expect(await repo.getAll()).toEqual([]);
	});

	it('manages selection mode start, replace, cancel, and complete', async () => {
		const store = new SectionsStore(repo, false);
		await store.load();

		expect(store.isSelecting).toBe(false);
		expect(store.pendingStartAyah).toBeNull();
		expect(await store.completeSelection({ surahIndex: 1, index: 7 })).toBeNull();

		store.startSelection({ surahIndex: 1, index: 1 });
		expect(store.isSelecting).toBe(true);
		expect(store.pendingStartAyah).toEqual({ surahIndex: 1, index: 1 });

		store.startSelection({ surahIndex: 2, index: 5 });
		expect(store.pendingStartAyah).toEqual({ surahIndex: 2, index: 5 });

		store.cancelSelection();
		expect(store.isSelecting).toBe(false);
		expect(store.pendingStartAyah).toBeNull();

		store.startSelection({ surahIndex: 2, index: 5 });
		const saved = await store.completeSelection({ surahIndex: 2, index: 1 });
		expect(saved?.id).toBe('2:1-2:5');
		expect(store.isSelecting).toBe(false);
		expect(store.pendingStartAyah).toBeNull();
		expect(store.items).toEqual([saved]);
	});
});
