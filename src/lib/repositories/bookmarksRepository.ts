import type { Ayah } from '#lib/quran/types.ts';
import { DB_NAME, STORES, withStore, type StoreName } from './db.ts';

export type BookmarkRecord = Ayah & {
	createdAt: number;
};

export class BookmarksRepository {
	#dbName: string;
	#store: StoreName = STORES.bookmarks;

	constructor(dbName: string = DB_NAME) {
		this.#dbName = dbName;
	}

	async insert(ayah: Ayah): Promise<BookmarkRecord> {
		const record: BookmarkRecord = {
			surahIndex: ayah.surahIndex,
			index: ayah.index,
			createdAt: Date.now()
		};
		await withStore(this.#dbName, this.#store, 'readwrite', (store) => store.put(record));
		return record;
	}

	async getAll(): Promise<BookmarkRecord[]> {
		return withStore(
			this.#dbName,
			this.#store,
			'readonly',
			(store) => store.getAll() as IDBRequest<BookmarkRecord[]>
		);
	}

	async get(ayah: Ayah): Promise<BookmarkRecord | undefined> {
		return withStore(
			this.#dbName,
			this.#store,
			'readonly',
			(store) => store.get([ayah.surahIndex, ayah.index]) as IDBRequest<BookmarkRecord | undefined>
		);
	}

	async delete(ayah: Ayah): Promise<void> {
		await withStore(this.#dbName, this.#store, 'readwrite', (store) =>
			store.delete([ayah.surahIndex, ayah.index])
		);
	}
}

export const bookmarksRepository = new BookmarksRepository();
