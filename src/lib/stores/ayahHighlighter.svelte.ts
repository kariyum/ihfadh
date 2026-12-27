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
		readonly startAyah?: Ayah,
		readonly endAyah: Ayah | null = null
	) {
		super(type);
	}

	static publishApply(startAyah: Ayah, endAyah: Ayah | null = null) {
		ayahHighlighter.handleEvent(new RecitingEvent('apply', startAyah, endAyah));
	}

	static publishUnapply() {
		ayahHighlighter.handleEvent(new RecitingEvent('unapply'));
	}

	apply() {
		if (!this.startAyah) return;
		this.highlight(this.startAyah);
		if (this.endAyah) {
			this.highlight(this.endAyah);
		}
	}

	unapply() {
		if (!this.startAyah) return;
		this.dim(this.startAyah);
		if (this.endAyah) {
			this.dim(this.endAyah);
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
