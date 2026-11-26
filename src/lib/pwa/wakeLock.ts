export class ScreenWakeLock {
	#sentinel: WakeLockSentinel | null = null;
	#wanted = false;
	#pending = false;
	#listening = false;

	#handleVisibilityChange = () => {
		if (document.visibilityState === 'visible' && this.#wanted) {
			void this.#acquire();
		}
	};

	#handleRelease = () => {
		this.#sentinel = null;
	};

	setActive(active: boolean) {
		if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;

		this.#wanted = active;

		if (active) {
			if (!this.#listening && typeof document !== 'undefined') {
				document.addEventListener('visibilitychange', this.#handleVisibilityChange);
				this.#listening = true;
			}
			if (typeof document === 'undefined' || document.visibilityState === 'visible') {
				void this.#acquire();
			}
		} else {
			void this.release();
		}
	}

	async #acquire() {
		if (this.#sentinel || this.#pending || !this.#wanted) return;
		if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;

		this.#pending = true;
		try {
			const sentinel = await navigator.wakeLock.request('screen');
			if (!this.#wanted) {
				await sentinel.release();
				return;
			}
			sentinel.addEventListener('release', this.#handleRelease);
			this.#sentinel = sentinel;
		} catch {
			// Wake lock can fail if the document is hidden, low battery, or disallowed by policy
		} finally {
			this.#pending = false;
		}
	}

	async release() {
		this.#wanted = false;
		if (this.#listening && typeof document !== 'undefined') {
			document.removeEventListener('visibilitychange', this.#handleVisibilityChange);
			this.#listening = false;
		}
		const sentinel = this.#sentinel;
		this.#sentinel = null;
		if (sentinel) {
			sentinel.removeEventListener('release', this.#handleRelease);
			try {
				await sentinel.release();
			} catch {
				// Ignore if already released
			}
		}
	}
}
