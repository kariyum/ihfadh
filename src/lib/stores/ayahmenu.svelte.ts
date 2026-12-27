import type { Ayah } from '#lib/quran/types.ts';
import { ContextMenuEvent } from './ayahHighlighter.svelte';

class AyahMenuState {
	selectedAyah: Ayah | null = $state(null);
	pos_x = $state(0);
	pos_y = $state(0);
	shown = $state(false);

	showAt(x: number, y: number) {
		this.pos_x = x;
		this.pos_y = y;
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
