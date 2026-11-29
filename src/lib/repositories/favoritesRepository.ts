import type { Ayah } from '#lib/quran/types.ts';
import { DB_NAME, STORES, withStore, type StoreName } from './db.ts';

export type FavoriteRecord = Ayah & {
	createdAt: number;
};

export class FavoritesRepository {
	#dbName: string;
	#store: StoreName = STORES.favorites;

	constructor(dbName: string = DB_NAME) {
		this.#dbName = dbName;
	}

	async insert(ayah: Ayah): Promise<FavoriteRecord> {
		const record: FavoriteRecord = {
			surahIndex: ayah.surahIndex,
			index: ayah.index,
			createdAt: Date.now()
		};
		await withStore(this.#dbName, this.#store, 'readwrite', (store) => store.put(record));
		return record;
	}

	async getAll(): Promise<FavoriteRecord[]> {
		return withStore(
			this.#dbName,
			this.#store,
			'readonly',
			(store) => store.getAll() as IDBRequest<FavoriteRecord[]>
		);
	}

	async get(ayah: Ayah): Promise<FavoriteRecord | undefined> {
		return withStore(
			this.#dbName,
			this.#store,
			'readonly',
			(store) => store.get([ayah.surahIndex, ayah.index]) as IDBRequest<FavoriteRecord | undefined>
		);
	}

	async delete(ayah: Ayah): Promise<void> {
		await withStore(this.#dbName, this.#store, 'readwrite', (store) =>
			store.delete([ayah.surahIndex, ayah.index])
		);
	}
}

export const favoritesRepository = new FavoritesRepository();
