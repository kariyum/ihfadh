export const DB_NAME = 'ayah-db';
export const DB_VERSION = 3;

export const STORES = {
	favorites: 'favorites',
	bookmarks: 'bookmarks',
	sections: 'sections'
} as const;

export type StoreName = (typeof STORES)[keyof typeof STORES];

const connections = new Map<string, Promise<IDBDatabase>>();

export function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
	return new Promise<T>((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
	});
}

export function transactionToPromise(tx: IDBTransaction): Promise<void> {
	return new Promise<void>((resolve, reject) => {
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
		tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
	});
}

function ensureSchema(db: IDBDatabase) {
	if (!db.objectStoreNames.contains(STORES.favorites)) {
		const favorites = db.createObjectStore(STORES.favorites, { keyPath: ['surahIndex', 'index'] });
		favorites.createIndex('createdAt', 'createdAt', { unique: false });
	}

	if (!db.objectStoreNames.contains(STORES.bookmarks)) {
		const bookmarks = db.createObjectStore(STORES.bookmarks, { keyPath: ['surahIndex', 'index'] });
		bookmarks.createIndex('createdAt', 'createdAt', { unique: false });
	}

	if (!db.objectStoreNames.contains(STORES.sections)) {
		const sections = db.createObjectStore(STORES.sections, { keyPath: 'id' });
		sections.createIndex('createdAt', 'createdAt', { unique: false });
	}
}

function migrate(db: IDBDatabase) {
	ensureSchema(db);
}

export function openDatabase(dbName: string = DB_NAME): Promise<IDBDatabase> {
	if (typeof indexedDB === 'undefined') {
		return Promise.reject(new Error('IndexedDB is not available in this environment'));
	}

	const existing = connections.get(dbName);
	if (existing) return existing;

	const pending = new Promise<IDBDatabase>((resolve, reject) => {
		const request = indexedDB.open(dbName, DB_VERSION);

		request.onupgradeneeded = () => {
			migrate(request.result);
		};

		request.onsuccess = () => {
			const db = request.result;
			db.onversionchange = () => {
				db.close();
				connections.delete(dbName);
			};
			db.onclose = () => {
				connections.delete(dbName);
			};
			resolve(db);
		};

		request.onerror = () => {
			connections.delete(dbName);
			reject(request.error ?? new Error(`Failed to open IndexedDB "${dbName}"`));
		};

		request.onblocked = () => {
			connections.delete(dbName);
			reject(new Error(`Opening IndexedDB "${dbName}" was blocked`));
		};
	});

	connections.set(dbName, pending);
	return pending;
}

export async function withStore<T>(
	dbName: string,
	storeName: StoreName,
	mode: IDBTransactionMode,
	operation: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
	const db = await openDatabase(dbName);
	const tx = db.transaction(storeName, mode);
	const store = tx.objectStore(storeName);

	const done = transactionToPromise(tx);
	const result = await requestToPromise(operation(store));
	await done;

	return result;
}

export async function closeDatabase(dbName: string = DB_NAME): Promise<void> {
	const existing = connections.get(dbName);
	if (!existing) return;

	connections.delete(dbName);
	try {
		const db = await existing;
		db.close();
	} catch {
		// Ignore errors from a failed open attempt
	}
}

export async function deleteDatabase(dbName: string = DB_NAME): Promise<void> {
	if (typeof indexedDB === 'undefined') return;

	await closeDatabase(dbName);

	await new Promise<void>((resolve, reject) => {
		const request = indexedDB.deleteDatabase(dbName);
		request.onsuccess = () => resolve();
		request.onerror = () =>
			reject(request.error ?? new Error(`Failed to delete IndexedDB "${dbName}"`));
		request.onblocked = () => reject(new Error(`Deleting IndexedDB "${dbName}" was blocked`));
	});
}
