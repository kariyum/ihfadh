<script lang="ts">
	import { reciters } from '#lib/quran/reciters.js';
	import { settings, type Theme } from '#lib/stores/settings.svelte.js';
	import { replaceState } from '$app/navigation';
	import { X, SunMoon, Sun, Moon, type LucideIcon } from '@lucide/svelte';
	import { tick } from 'svelte';

	interface Props {
		open: boolean;
	}

	let { open }: Props = $props();

	let overlayEl: HTMLDivElement | undefined = $state();

	const themes: { id: Theme; label: string; icon: LucideIcon }[] = [
		{ id: 'system', label: 'النظام', icon: SunMoon },
		{ id: 'dark', label: 'داكن', icon: Moon },
		{ id: 'light', label: 'فاتح', icon: Sun }
	];

	$effect(() => {
		if (open) {
			void tick().then(() => overlayEl?.focus());
		}
	});

	function close() {
		if (history.length > 1) {
			history.back();
		} else {
			replaceState('', {});
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		}
	}
</script>

<div
	bind:this={overlayEl}
	class="settings-overlay fullscreen-overlay"
	class:open
	dir="rtl"
	role="dialog"
	aria-modal="true"
	aria-hidden={!open}
	inert={!open}
	aria-labelledby="settings-title"
	tabindex="-1"
	onkeydown={handleKeydown}
>
	<header class="overlay-header arabic">
		<h1 id="settings-title">الإعدادات</h1>
		<button type="button" class="close-btn" onclick={close} aria-label="إغلاق الإعدادات">
			<X size="22" />
		</button>
	</header>

	<div class="settings-content">
		<section>
			<h2 class="arabic">المظهر</h2>
			<div class="theme-options" role="radiogroup" aria-label="المظهر">
				{#each themes as theme (theme.id)}
					<label class="theme-option" class:selected={settings.theme === theme.id}>
						<input
							type="radio"
							name="theme"
							value={theme.id}
							checked={settings.theme === theme.id}
							onchange={() => settings.setTheme(theme.id)}
						/>
						<div class="theme-option-label">
							<theme.icon size="18" />
							<span class="arabic shift-up">{theme.label}</span>
						</div>
					</label>
				{/each}
			</div>
		</section>

		<section>
			<h2 class="arabic">القارئ</h2>
			<div class="options arabic" role="radiogroup" aria-label="القارئ">
				{#each reciters as reciter (reciter.id)}
					<label class="option" class:selected={settings.reciterId === reciter.id}>
						<input
							type="radio"
							name="reciter"
							value={reciter.id}
							checked={settings.reciterId === reciter.id}
							onchange={() => settings.setReciter(reciter.id)}
						/>
						<span class="shift-up">{reciter.nameArabic}</span>
					</label>
				{/each}
			</div>
		</section>

		<section>
			<h2 class="arabic">التلاوة</h2>
			<div class="options arabic">
				<label class="toggle">
					<input
						type="checkbox"
						checked={settings.autoPageTurn}
						onchange={(event) => settings.setAutoPageTurn(event.currentTarget.checked)}
					/>
					<span class="shift-up">تقليب الصفحات تلقائيًا مع تقدم التلاوة</span>
				</label>
				<label class="toggle">
					<input
						type="checkbox"
						checked={settings.keepScreenAwake}
						onchange={(event) => settings.setKeepScreenAwake(event.currentTarget.checked)}
					/>
					<span class="shift-up">إبقاء الشاشة مضاءة أثناء القراءة أو التلاوة</span>
				</label>
			</div>
		</section>
	</div>
</div>

<style>
	.settings-overlay {
		position: fixed;
		inset: 0;
		z-index: 20;
		display: grid;
		grid-template-rows: auto 1fr;
		background: var(--bg);
		color: var(--text);
		outline: none;
	}

	.overlay-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.6rem 1rem;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}

	.close-btn {
		border: none;
		background: transparent;
		color: var(--text);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border-radius: 50%;
		flex-shrink: 0;
	}

	h1 {
		font-size: 1.2rem;
		font-weight: 400;
		line-height: 1.2;
		margin: 0;
		transform: translateY(-0.28em);
	}

	.settings-content {
		overflow-y: auto;
		padding: 1.25rem 1rem 3rem;
	}

	h2 {
		font-size: 1rem;
		font-weight: 400;
		margin: 0 0 0.5rem;
	}

	section {
		margin-bottom: 2rem;
	}

	.theme-options {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 1px;
		background-color: var(--border);
		border: 1px solid var(--border);
		border-radius: 5px;
		overflow: hidden;
		text-align: center;
	}

	.theme-option {
		background-color: var(--surface);
		padding: 0.7rem 0rem;
		cursor: pointer;
	}

	input[type='radio'] {
		z-index: -1;
		position: absolute;
		left: 0;
		bottom: 0;
		display: none;
	}

	.theme-option.selected {
		background-color: var(--accent-soft);
		color: var(--accent);
	}

	.theme-option-label {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		justify-content: center;
	}

	.theme-option > input {
		appearance: none;
	}

	.options {
		display: flex;
		flex-direction: column;
		gap: 1px;
		background-color: var(--border);
		border: 1px solid var(--border);
		border-radius: 5px;
		overflow: hidden;
	}

	.option,
	.toggle {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.5rem 1rem;
		background: var(--surface);
		border: none;
		cursor: pointer;
	}

	.toggle {
		padding: 0.5rem 0.5rem;
	}

	.option.selected {
		border-color: var(--accent);
		background: var(--accent-soft);
	}

	.muted {
		color: var(--muted);
		font-size: 0.9rem;
	}
</style>
