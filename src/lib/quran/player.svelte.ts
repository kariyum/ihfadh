import { browser } from '$app/env';
import { appState } from '#lib/stores/appState.svelte.js';
import { settings } from '#lib/stores/settings.svelte.js';
import { getVerseAudioSource, verseAudioUrl } from './audio';
import type { QuranIndexKeeper } from './quran';
import { SilentAudioKeeper } from './silentAudio';
import type { Ayah } from './types';
import { RecitingEvent } from '#lib/stores/ayahHighlighter.svelte.ts';

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'paused';

export class Player {
	error = $state<string | null>(null);
	status = $state<PlayerStatus>('idle');

	currentAyah = $state<Ayah | null>(null);
	currentAyahDuration = $state<number | null>(null);
	#startAyah = $state<Ayah | null>(null);
	#endAyah = $state<Ayah | null>(null);

	get startAyah() {
		return this.#startAyah;
	}

	get endAyah() {
		return this.#endAyah;
	}

	#audioContext: AudioContext | null = null;
	#silentAudio: SilentAudioKeeper | null = null;
	#sources: AudioBufferSourceNode[] = [];
	#scheduledDurations: number[] = [];
	#currentAyahStartTime: number = 0;
	#scheduledEndTime: number = 0;
	#pendingGap: number = 0;
	#quranIndexKeeper: QuranIndexKeeper;
	#loopPromise: Promise<void> | null = null;
	#ayahToSchedule: Ayah | null = null;
	#onReciteHandlers: ((previous: Ayah | null, next: Ayah | null) => void)[] = [];
	#ayahBufferCount: number = 0;
	#cancelScheduleTimeout: () => void = () => {};
	#state: number = 0;
	#schedulePromise: Promise<void> = new Promise((resolve) => resolve());
	#hasActiveSession: boolean = false;

	constructor(quranIndexKeeper: QuranIndexKeeper) {
		this.#quranIndexKeeper = quranIndexKeeper;
		if (browser) {
			this.#audioContext = new AudioContext();
			this.#silentAudio = new SilentAudioKeeper(() => {
				if (this.status === 'playing' || this.status === 'loading') {
					void this.pause();
				}
			});
			this.#restoreState();
		}
	}

	#restoreState() {
		const saved = appState.playback;
		if (!saved || !this.#quranIndexKeeper.isValidAyah(saved.currentAyah)) return;
		this.currentAyah = saved.currentAyah;
		this.#startAyah =
			saved.startAyah && this.#quranIndexKeeper.isValidAyah(saved.startAyah)
				? saved.startAyah
				: saved.currentAyah;
		this.#endAyah =
			saved.endAyah && this.#quranIndexKeeper.isValidAyah(saved.endAyah) ? saved.endAyah : null;
		this.status = 'paused';
		RecitingEvent.publishApply(this.currentAyah, this.#startAyah, this.#endAyah);
	}

	#persistState() {
		if (!this.currentAyah) {
			appState.setPlayback(null);
			return;
		}
		appState.setPlayback({
			currentAyah: this.currentAyah,
			startAyah: this.#startAyah,
			endAyah: this.#endAyah
		});
	}

	async playSurah(surahIndex: number) {
		await this.play(
			this.#quranIndexKeeper.firstAyahOfSurah(surahIndex),
			this.#quranIndexKeeper.lastAyahOfSurah(surahIndex)
		);
	}

	async play(ayah: Ayah, lastAyah: Ayah | null = null) {
		await this.#startPlayback(ayah, ayah, lastAyah);
	}

	async load(ayah: Ayah, lastAyah: Ayah | null = null) {
		this.#silentAudio?.pause();
		await this.#stopInternal(false);
		this.#startAyah = ayah;
		this.currentAyah = ayah;
		this.#endAyah = lastAyah;
		this.#hasActiveSession = false;
		this.status = 'paused';
		this.error = null;
		this.#persistState();
		this.notifyOnRecite(null, this.currentAyah);
	}

	get currentAyahPosition(): number {
		if (!this.#audioContext || !this.currentAyahDuration) return 0;
		const elapsed = this.#audioContext.currentTime - this.#currentAyahStartTime;
		return Math.min(this.currentAyahDuration, Math.max(0, elapsed));
	}

	async #startPlayback(currentAyah: Ayah, startAyah: Ayah, endAyah: Ayah | null) {
		if (!this.#audioContext) return;
		this.#silentAudio?.play();
		await this.#stopInternal(false);
		this.#startAyah = startAyah;
		this.currentAyah = currentAyah;
		this.#ayahToSchedule = currentAyah;
		this.#endAyah = endAyah;
		this.#hasActiveSession = true;
		this.#persistState();

		this.status = 'loading';
		this.error = null;
		this.#scheduledEndTime = 0;

		this.notifyOnRecite(null, this.currentAyah);
		this.playLoop(this.#state);

		await this.#audioContext.resume();
		this.status = 'playing';
	}

	private sameAyah(a: Ayah | null, b: Ayah | null) {
		return !!a && !!b && a.surahIndex === b.surahIndex && a.index === b.index;
	}

	private nextInRange(ayah: Ayah): Ayah | null {
		if (this.#endAyah && this.#startAyah && this.sameAyah(ayah, this.#endAyah)) {
			return this.#startAyah;
		}
		return this.#quranIndexKeeper.next(ayah);
	}

	private previousInRange(ayah: Ayah): Ayah | null {
		if (this.#endAyah && this.#startAyah && this.sameAyah(ayah, this.#startAyah)) {
			return this.#endAyah;
		}
		return this.#quranIndexKeeper.previous(ayah);
	}

	private notifyOnRecite(currentAyah: Ayah | null, nextAyah: Ayah | null) {
		if (nextAyah) {
			RecitingEvent.publishApply(nextAyah, this.#startAyah, this.#endAyah);
		} else {
			RecitingEvent.publishUnapply();
		}
		for (const handler of this.#onReciteHandlers) {
			handler(currentAyah, nextAyah);
		}
	}

	private async schedule(state: number) {
		if (!this.#audioContext || !this.#ayahToSchedule) return;
		const data = await getVerseAudioSource(verseAudioUrl(settings.reciter, this.#ayahToSchedule));
		const source = this.#audioContext.createBufferSource();
		source.buffer = await this.#audioContext.decodeAudioData(data.arrayBuffer);
		if (state == this.#state) {
			source.onended = () => this.onVerseEnd();
			source.connect(this.#audioContext.destination);
			const startTime =
				Math.max(this.#audioContext.currentTime, this.#scheduledEndTime) + this.#pendingGap;
			this.#pendingGap = 0;
			source.start(startTime);
			this.#sources.push(source);
			this.#scheduledDurations.push(source.buffer.duration);
			if (this.#scheduledDurations.length === 1) {
				this.#currentAyahStartTime = startTime;
				this.currentAyahDuration = source.buffer.duration;
			}
			this.#scheduledEndTime = startTime + source.buffer.duration - 0.08;
			const wrapped = !!this.#endAyah && this.sameAyah(this.#ayahToSchedule, this.#endAyah);
			this.#ayahToSchedule = this.nextInRange(this.#ayahToSchedule);
			// delay only between replays, never before the first recitation
			if (wrapped) this.#pendingGap = settings.loopDelay;
			this.#ayahBufferCount += 1;
			this.error = null;
		}
	}

	private onVerseEnd() {
		if (this.currentAyah) {
			const nextAyah = this.nextInRange(this.currentAyah);
			this.#scheduledDurations.shift();
			if (!nextAyah) {
				this.status = 'idle';
				this.#hasActiveSession = false;
				this.currentAyahDuration = null;
				this.#silentAudio?.pause();
			} else {
				this.#currentAyahStartTime = this.#audioContext?.currentTime ?? 0;
				this.currentAyahDuration = this.#scheduledDurations[0] ?? null;
			}

			this.notifyOnRecite(this.currentAyah, nextAyah);
			this.currentAyah = nextAyah;
			this.#ayahBufferCount -= 1;
			this.#persistState();
		}
	}

	private async playLoop(state: number) {
		const timeoutId = setTimeout(async () => {
			if (this.#ayahBufferCount < 5 && state == this.#state) {
				this.#schedulePromise = this.schedule(state).catch((error) => {
					this.error = String(error);
				});
				await this.#schedulePromise;
			}
			if (state == this.#state) this.playLoop(state);
		}, 500);
		this.#cancelScheduleTimeout = () => clearTimeout(timeoutId);
	}

	async pause() {
		this.#silentAudio?.pause();
		await this.#audioContext?.suspend();
		this.status = 'paused';
	}

	async resume() {
		if (!this.currentAyah) return;
		this.#silentAudio?.play();
		if (!this.#hasActiveSession) {
			await this.#startPlayback(
				this.currentAyah,
				this.#startAyah ?? this.currentAyah,
				this.#endAyah
			);
			return;
		}
		this.status = 'loading';
		await this.#audioContext?.resume();
		this.status = 'playing';
	}

	toggle() {
		if (this.status === 'playing') void this.pause();
		else if (this.currentAyah) void this.resume();
	}

	async next() {
		if (!this.currentAyah) return;
		const target = this.nextInRange(this.currentAyah);
		if (!target) return;
		await this.#jumpToAyah(target);
	}

	async previous() {
		if (!this.currentAyah) return;
		const target = this.previousInRange(this.currentAyah);
		if (!target) return;
		await this.#jumpToAyah(target);
	}

	async #jumpToAyah(target: Ayah) {
		const startAyah = this.#startAyah ?? target;
		const endAyah = this.#endAyah;
		if (this.status === 'playing' || this.status === 'loading') {
			await this.#startPlayback(target, startAyah, endAyah);
			return;
		}
		const previous = this.currentAyah;
		this.currentAyah = target;
		this.#hasActiveSession = false;
		this.notifyOnRecite(previous, target);
		this.#persistState();
	}

	onRecite(handler: (previous: Ayah | null, next: Ayah | null) => void): () => void {
		this.#onReciteHandlers.push(handler);
		return () => {
			this.#onReciteHandlers = this.#onReciteHandlers.filter((h) => h !== handler);
		};
	}

	async stop() {
		await this.#stopInternal(true);
	}

	async #stopInternal(clearPersisted: boolean) {
		this.#state += 1;
		await this.#schedulePromise;
		this.#cancelScheduleTimeout();
		this.stopSources();
		this.notifyOnRecite(this.currentAyah, null);
		this.#sources = [];
		this.#scheduledDurations = [];
		this.#currentAyahStartTime = 0;
		this.currentAyahDuration = null;
		this.#ayahBufferCount = 0;
		this.#scheduledEndTime = 0;
		this.#pendingGap = 0;
		this.#startAyah = null;
		this.#endAyah = null;
		this.currentAyah = null;
		this.#ayahToSchedule = null;
		this.#hasActiveSession = false;
		this.status = 'idle';
		if (clearPersisted) {
			this.#silentAudio?.pause();
			appState.setPlayback(null);
		}
	}

	private stopSources() {
		for (const source of this.#sources) {
			source.onended = null;
			try {
				source.stop();
			} catch (error) {
				console.error(error);
			}
		}
	}
}
