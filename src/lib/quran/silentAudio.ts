/**
 * Builds a valid 16-bit mono PCM WAV buffer containing pure silence.
 * Duration defaults to 10s so Android Chrome's Media Session (>5s threshold)
 * and iOS Safari's Now Playing / background audio session stay active.
 */
export function createSilentWavBuffer(durationSeconds = 10, sampleRate = 8000): ArrayBuffer {
	const numChannels = 1;
	const bitsPerSample = 16;
	const bytesPerSample = bitsPerSample / 8;
	const numSamples = Math.max(1, Math.round(durationSeconds * sampleRate));
	const dataSize = numSamples * numChannels * bytesPerSample;
	const buffer = new ArrayBuffer(44 + dataSize);
	const view = new DataView(buffer);

	const writeAscii = (offset: number, text: string) => {
		for (let i = 0; i < text.length; i++) {
			view.setUint8(offset + i, text.charCodeAt(i));
		}
	};

	writeAscii(0, 'RIFF');
	view.setUint32(4, 36 + dataSize, true);
	writeAscii(8, 'WAVE');
	writeAscii(12, 'fmt ');
	view.setUint32(16, 16, true); // PCM header size
	view.setUint16(20, 1, true); // PCM format
	view.setUint16(22, numChannels, true);
	view.setUint32(24, sampleRate, true);
	view.setUint32(28, sampleRate * numChannels * bytesPerSample, true); // byte rate
	view.setUint16(32, numChannels * bytesPerSample, true); // block align
	view.setUint16(34, bitsPerSample, true);
	writeAscii(36, 'data');
	view.setUint32(40, dataSize, true);
	// Remaining bytes are already zero-filled (16-bit signed PCM silence)

	return buffer;
}

/**
 * Companion looping silent <audio> element that keeps an active HTMLMediaElement
 * session alive alongside Web Audio API playback for Android/iOS lock-screen
 * Media Session controls and background audio.
 */
export class SilentAudioKeeper {
	#audio: HTMLAudioElement | null = null;
	#objectUrl: string | null = null;
	#wanted = false;
	#onExternalPause?: () => void;

	constructor(onExternalPause?: () => void) {
		this.#onExternalPause = onExternalPause;
	}

	#ensureAudio(): HTMLAudioElement | null {
		if (this.#audio) return this.#audio;
		if (typeof document === 'undefined' || typeof URL === 'undefined') return null;

		const wav = createSilentWavBuffer();
		const blob = new Blob([wav], { type: 'audio/wav' });
		this.#objectUrl = URL.createObjectURL(blob);

		const audio = document.createElement('audio');
		audio.src = this.#objectUrl;
		audio.loop = true;
		audio.preload = 'auto';
		audio.setAttribute('playsinline', '');
		audio.setAttribute('aria-hidden', 'true');
		audio.addEventListener('pause', () => {
			if (this.#wanted) {
				this.#wanted = false;
				this.#onExternalPause?.();
			}
		});

		this.#audio = audio;
		return audio;
	}

	play() {
		this.#wanted = true;
		const audio = this.#ensureAudio();
		if (!audio) return;
		if (!audio.paused) return;
		void audio.play().catch(() => {
			// Ignore autoplay rejection if triggered outside a user gesture
		});
	}

	pause() {
		this.#wanted = false;
		const audio = this.#audio;
		if (!audio || audio.paused) return;
		audio.pause();
	}

	destroy() {
		this.pause();
		if (this.#audio) {
			this.#audio.removeAttribute('src');
			this.#audio.load();
			this.#audio = null;
		}
		if (this.#objectUrl) {
			URL.revokeObjectURL(this.#objectUrl);
			this.#objectUrl = null;
		}
	}
}
