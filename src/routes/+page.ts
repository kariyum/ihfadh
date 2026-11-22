import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { appState } from '#lib/stores/appState.svelte.js';
import type { PageLoad } from './$types';

export const load: PageLoad = () => {
	redirect(302, resolve(`/quran?page=${appState.lastPage}`));
};
