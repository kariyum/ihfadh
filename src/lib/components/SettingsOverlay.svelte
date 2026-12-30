<script lang="ts">
	import Overlay from '#lib/components/Overlay.svelte';
	import { reciters } from '#lib/quran/reciters.js';
	import { settings, type Theme } from '#lib/stores/settings.svelte.js';
	import { Moon, Sun, SunMoon, type LucideIcon } from '@lucide/svelte';

	interface Props {
		open: boolean;
	}

	let { open }: Props = $props();

	const themes: { id: Theme; label: string; icon: LucideIcon }[] = [
		{ id: 'system', label: 'النظام', icon: SunMoon },
		{ id: 'dark', label: 'داكن', icon: Moon },
		{ id: 'light', label: 'فاتح', icon: Sun }
	];
</script>

<Overlay {open} title="الإعدادات">
	<div class="settings-content" dir="rtl">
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
</Overlay>

<style>
	.settings-content {
		background: var(--bg);
		min-height: 100%;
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
</style>
