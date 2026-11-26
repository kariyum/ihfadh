import { describe, expect, it } from 'vitest';
import { createSilentWavBuffer } from './silentAudio';

describe('createSilentWavBuffer', () => {
	it('creates a valid 16-bit mono PCM silent WAV buffer of the requested duration', () => {
		const buffer = createSilentWavBuffer(10, 8000);
		expect(buffer.byteLength).toBe(44 + 10 * 8000 * 2);

		const view = new DataView(buffer);
		const ascii = (offset: number, len: number) =>
			String.fromCharCode(...new Uint8Array(buffer, offset, len));

		expect(ascii(0, 4)).toBe('RIFF');
		expect(ascii(8, 4)).toBe('WAVE');
		expect(ascii(12, 4)).toBe('fmt ');
		expect(view.getUint16(20, true)).toBe(1); // PCM
		expect(view.getUint16(22, true)).toBe(1); // mono
		expect(view.getUint32(24, true)).toBe(8000); // sample rate
		expect(view.getUint16(34, true)).toBe(16); // bits per sample
		expect(ascii(36, 4)).toBe('data');
		expect(view.getUint32(40, true)).toBe(10 * 8000 * 2);

		// Verify sample data is silent (all zeros)
		const samples = new Int16Array(buffer, 44);
		expect(samples[0]).toBe(0);
		expect(samples[samples.length - 1]).toBe(0);
	});
});
