import type { Ayah } from '#lib/quran/types.ts';
import { SvelteMap } from 'svelte/reactivity';

function ayahKey(ayah: Ayah) {
	return `${ayah.surahIndex}-${ayah.index}`;
}

type HighlighterEvent = 'StartReciting' | 'StopReciting' | 'StartSection' | 'EndSection';

class AyahHighlighter {
	#els: SvelteMap<string, SVGPathElement> = new SvelteMap();

	highlight(ayah: Ayah) {
		this.#els.get(ayahKey(ayah))?.setAttribute('aria-pressed', 'true');
	}

	dim(ayah: Ayah) {
		this.#els.get(ayahKey(ayah))?.setAttribute('aria-pressed', 'false');
	}

    handleEvent(event: HighlighterEvent) {
        
	}
}

export const ayahHighlighter = new AyahHighlighter();
