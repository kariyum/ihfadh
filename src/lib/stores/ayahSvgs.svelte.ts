import type { Ayah } from '#lib/quran/types.ts';
import { SvelteMap } from 'svelte/reactivity';

function ayahKey(ayah: Ayah) {
	return `${ayah.surahIndex}-${ayah.index}`;
}

function compareAyah(a: Ayah, b: Ayah): number {
	if (a.surahIndex !== b.surahIndex) return a.surahIndex - b.surahIndex;
	return a.index - b.index;
}

class QuranSvgs {
	#els: SvelteMap<string, { ayah: Ayah; el: SVGPathElement }> = new SvelteMap();

	add(ayah: Ayah, svg: SVGPathElement) {
		this.#els.set(ayahKey(ayah), { ayah, el: svg });
		return () => this.#els.delete(ayahKey(ayah));
	}

	remove(ayah: Ayah) {
		return this.#els.delete(ayahKey(ayah));
	}

	get(ayah: Ayah): SVGPathElement | undefined {
		return this.#els.get(ayahKey(ayah))?.el;
	}

	inRange(start: Ayah, end: Ayah): SVGPathElement[] {
		const result: SVGPathElement[] = [];
		for (const { ayah, el } of this.#els.values()) {
			if (compareAyah(ayah, start) >= 0 && compareAyah(ayah, end) <= 0) {
				result.push(el);
			}
		}
		return result;
	}
}

export const quranSvgs = new QuranSvgs();
