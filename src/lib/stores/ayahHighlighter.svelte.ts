import type { Ayah } from '#lib/quran/types.ts';
import { quranSvgs } from './ayahSvgs.svelte';

export type EventType = 'apply' | 'unapply';

export abstract class HighlighterEvent {
	abstract readonly kind: string;
	readonly type: EventType;

	constructor(type: EventType) {
		this.type = type;
	}

	protected highlight(ayah: Ayah) {
		quranSvgs.get(ayah)?.setAttribute('aria-pressed', 'true');
	}

	protected dim(ayah: Ayah) {
		quranSvgs.get(ayah)?.setAttribute('aria-pressed', 'false');
	}

	abstract apply(): void;
	abstract unapply(): void;
}

export class RecitingEvent extends HighlighterEvent {
	readonly kind = 'reciting';

	private constructor(
		type: EventType,
		readonly currentAyah?: Ayah,
		readonly startAyah: Ayah | null = null,
		readonly endAyah: Ayah | null = null
	) {
		super(type);
	}

	static publishApply(
		currentAyah: Ayah,
		startAyah: Ayah | null = null,
		endAyah: Ayah | null = null
	) {
		ayahHighlighter.handleEvent(new RecitingEvent('apply', currentAyah, startAyah, endAyah));
	}

	static publishUnapply() {
		ayahHighlighter.handleEvent(new RecitingEvent('unapply'));
	}

	apply() {
		if (this.startAyah && this.endAyah) {
			for (const el of quranSvgs.inRange(this.startAyah, this.endAyah)) {
				el.setAttribute('data-reciting-range', 'true');
			}
		}
		if (this.currentAyah) {
			this.highlight(this.currentAyah);
		}
	}

	unapply() {
		if (this.startAyah && this.endAyah) {
			for (const el of quranSvgs.inRange(this.startAyah, this.endAyah)) {
				el.removeAttribute('data-reciting-range');
			}
		}
		if (this.currentAyah) {
			this.dim(this.currentAyah);
		}
	}
}

export class SectionEvent extends HighlighterEvent {
	readonly kind = 'section';

	private constructor(
		type: EventType,
		readonly startAyah?: Ayah
	) {
		super(type);
	}

	static publishApply(startAyah: Ayah) {
		ayahHighlighter.handleEvent(new SectionEvent('apply', startAyah));
	}

	static publishUnapply() {
		ayahHighlighter.handleEvent(new SectionEvent('unapply'));
	}

	apply() {
		if (!this.startAyah) return;
		quranSvgs.get(this.startAyah)?.setAttribute('data-section-start', 'true');
	}

	unapply() {
		if (!this.startAyah) return;
		quranSvgs.get(this.startAyah)?.removeAttribute('data-section-start');
	}
}

export class ContextMenuEvent extends HighlighterEvent {
	readonly kind = 'context_menu';

	private constructor(
		type: EventType,
		readonly ayah?: Ayah
	) {
		super(type);
	}

	static publishApply(ayah: Ayah) {
		ayahHighlighter.handleEvent(new ContextMenuEvent('apply', ayah));
	}

	static publishUnapply() {
		ayahHighlighter.handleEvent(new ContextMenuEvent('unapply'));
	}

	apply() {
		if (!this.ayah) return;
		this.highlight(this.ayah);
	}

	unapply() {
		if (!this.ayah) return;
		this.dim(this.ayah);
	}
}

class AyahHighlighter {
	#eventStack = $state<HighlighterEvent[]>([]);

	constructor() {
		$effect.root(() => {
			$effect(() => {
				const active = this.#eventStack.at(-1);
				if (!active) return;
				active.apply();
				return () => active.unapply();
			});
		});
	}

	handleEvent(event: HighlighterEvent) {
		const index = this.#eventStack.findIndex((e) => e.kind === event.kind);
		if (event.type === 'apply') {
			if (index !== -1) {
				this.#eventStack[index] = event;
			} else {
				this.#eventStack.push(event);
			}
		} else if (index !== -1) {
			this.#eventStack.splice(index, 1);
		}
	}
}

export const ayahHighlighter = new AyahHighlighter();
