import type { Ayah } from '#lib/quran/types.ts';
import { DB_NAME, STORES, withStore, type StoreName } from './db.ts';

export type SectionRecord = {
	id: string;
	start: Ayah;
	end: Ayah;
	createdAt: number;
};

function compareAyah(a: Ayah, b: Ayah): number {
	if (a.surahIndex !== b.surahIndex) return a.surahIndex - b.surahIndex;
	return a.index - b.index;
}

export function normalizeRange(a: Ayah, b: Ayah): { start: Ayah; end: Ayah } {
	const [first, second] = compareAyah(a, b) <= 0 ? [a, b] : [b, a];
	return {
		start: { surahIndex: first.surahIndex, index: first.index },
		end: { surahIndex: second.surahIndex, index: second.index }
	};
}

export function sectionId(start: Ayah, end: Ayah): string {
	return `${start.surahIndex}:${start.index}-${end.surahIndex}:${end.index}`;
}

export class SectionsRepository {
	#dbName: string;
	#store: StoreName = STORES.sections;

	constructor(dbName: string = DB_NAME) {
		this.#dbName = dbName;
	}

	async insert(a: Ayah, b: Ayah): Promise<SectionRecord> {
		const { start, end } = normalizeRange(a, b);
		const record: SectionRecord = {
			id: sectionId(start, end),
			start,
			end,
			createdAt: Date.now()
		};
		await withStore(this.#dbName, this.#store, 'readwrite', (store) => store.put(record));
		return record;
	}

	async getAll(): Promise<SectionRecord[]> {
		return withStore(
			this.#dbName,
			this.#store,
			'readonly',
			(store) => store.getAll() as IDBRequest<SectionRecord[]>
		);
	}

	async get(id: string): Promise<SectionRecord | undefined> {
		return withStore(
			this.#dbName,
			this.#store,
			'readonly',
			(store) => store.get(id) as IDBRequest<SectionRecord | undefined>
		);
	}

	async delete(id: string): Promise<void> {
		await withStore(this.#dbName, this.#store, 'readwrite', (store) => store.delete(id));
	}
}

export const sectionsRepository = new SectionsRepository();
