// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			overlay?: 'menu' | 'quranSearch' | 'settings' | 'bookmarks' | 'favorites' | 'sections';
			sectionSelection?: boolean;
		}
		// interface Platform {}
	}
}

export {};
