import type { Ayah } from '#lib/quran/types.ts';
import { ContextMenuEvent } from './ayahHighlighter.svelte';

class AyahMenuState {
	selectedAyah: Ayah | null = $state(null);
	anchorX = $state(0);
	anchorY = $state(0);
	shown = $state(false);

	showNear(x: number, y: number) {
		this.anchorX = x;
		this.anchorY = y;
		this.shown = true;
		if (this.selectedAyah) {
			ContextMenuEvent.publishApply(this.selectedAyah);
		}
	}

	hide() {
		this.shown = false;
		ContextMenuEvent.publishUnapply();
	}

	select(ayah: Ayah) {
		this.selectedAyah = ayah;
		if (this.shown) {
			ContextMenuEvent.publishApply(ayah);
		}
	}
}

export const ayahMenuState = new AyahMenuState();

window.addEventListener('pointerdown', (e) => {
	if (e.target instanceof Element && e.target.closest('[data-ayah-menu]')) return;
	if (ayahMenuState.shown) ayahMenuState.hide();
});
