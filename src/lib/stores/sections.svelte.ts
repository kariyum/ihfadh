import { browser } from '$app/env';
import { page } from '$app/state';
import type { Ayah } from '#lib/quran/types.ts';
import {
	sectionsRepository,
	type SectionRecord,
	type SectionsRepository
} from '#lib/repositories/index.ts';
import { SvelteMap } from 'svelte/reactivity';
import { SectionEvent } from './ayahHighlighter.svelte';
import { untrack } from 'svelte';

export class SectionsStore {
	#repo: SectionsRepository;
	#items = new SvelteMap<string, SectionRecord>();
	#loaded = $state(false);
	#loading: Promise<void> | null = null;
	#pendingStartAyah = $state<Ayah | null>(null);

	constructor(repo: SectionsRepository = sectionsRepository, autoLoad = browser) {
		this.#repo = repo;
		if (autoLoad) {
			void this.load();
			$effect.root(() => {
				$effect(() => {
					const sectionSelectionState = Boolean(page.state.sectionSelection);
					if (!sectionSelectionState && untrack(() => this.isSelecting)) {
						this.cancelSelection();
					}
				});
			});
		}
	}

	get loaded(): boolean {
		return this.#loaded;
	}

	get items(): SectionRecord[] {
		return Array.from(this.#items.values());
	}

	get pendingStartAyah(): Ayah | null {
		return this.#pendingStartAyah;
	}

	get isSelecting(): boolean {
		return this.#pendingStartAyah !== null;
	}

	async load(): Promise<void> {
		if (this.#loading) return this.#loading;

		this.#loading = (async () => {
			try {
				const records = await this.#repo.getAll();
				this.#items.clear();
				for (const record of records) {
					this.#items.set(record.id, record);
				}
				this.#loaded = true;
			} finally {
				this.#loading = null;
			}
		})();

		return this.#loading;
	}

	async add(start: Ayah, end: Ayah): Promise<SectionRecord> {
		const record = await this.#repo.insert(start, end);
		this.#items.set(record.id, record);
		return record;
	}

	async remove(id: string): Promise<void> {
		await this.#repo.delete(id);
		this.#items.delete(id);
	}

	startSelection(startAyah: Ayah): void {
		this.#pendingStartAyah = { surahIndex: startAyah.surahIndex, index: startAyah.index };
        SectionEvent.publishApply(startAyah);
	}

	cancelSelection(): void {
		this.#pendingStartAyah = null;
		SectionEvent.publishUnapply();
	}

	async completeSelection(endAyah: Ayah): Promise<SectionRecord | null> {
		const start = this.#pendingStartAyah;
		if (!start) return null;
		this.#pendingStartAyah = null;
		SectionEvent.publishUnapply();
		return this.add(start, endAyah);
	}
}

export const sections = new SectionsStore();
