import type { Ayah } from '#lib/quran/types.ts';
import { SvelteMap } from 'svelte/reactivity';

function ayahKey(ayah: Ayah) {
	return `${ayah.surahIndex}-${ayah.index}`;
}

class QuranSvgs {
	#els: SvelteMap<string, SVGPathElement> = new SvelteMap();

	add(ayah: Ayah, svg: SVGPathElement) {
		this.#els.set(ayahKey(ayah), svg);
		return () => this.#els.delete(ayahKey(ayah));
	}

	remove(ayah: Ayah) {
		return this.#els.delete(ayahKey(ayah));
	}

	get(ayah: Ayah): SVGPathElement | undefined {
		return this.#els.get(ayahKey(ayah));
	}
}

export const quranSvgs = new QuranSvgs();
