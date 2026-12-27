<script lang="ts">
	import { quranIndexKeeper } from '#lib/quran/data.ts';
	import { toArabicNumeral } from '#lib/quran/format.ts';
	import { sections } from '#lib/stores/sections.svelte.ts';

	const startAyah = $derived(sections.pendingStartAyah);
	const startLabel = $derived.by(() => {
		if (!startAyah) return '';
		const surahName =
			quranIndexKeeper.getSurah(startAyah.surahIndex)?.nameArabic ??
			`سورة ${toArabicNumeral(startAyah.surahIndex)}`;
		return `${surahName} آية ${toArabicNumeral(startAyah.index)}`;
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && sections.isSelecting) {
			event.preventDefault();
			sections.cancelSelection();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if startAyah}
	<div class="selection-banner" role="status" aria-live="polite">
		<div class="banner-text">
			<span class="arabic start-ref">{startLabel}</span>
			<span class="prompt">اختر آية النهاية</span>
		</div>
		<button type="button" class="cancel-btn" onclick={() => sections.cancelSelection()}>
			إلغاء
		</button>
	</div>
{/if}

<style>
	.selection-banner {
		position: fixed;
		bottom: 1.5rem;
		left: 50%;
		transform: translateX(-50%);
		z-index: 15;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		max-width: calc(100dvw - 1.5rem);
		padding: 0.45rem 0.85rem;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--surface);
		color: var(--text);
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.12);
		direction: rtl;
	}

	.banner-text {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
		font-size: 0.9rem;
	}

	.start-ref {
		color: var(--gold);
		font-weight: 600;
		white-space: nowrap;
		margin-bottom: 0.4rem;
	}

	.prompt {
		color: var(--muted);
		white-space: nowrap;
	}

	.cancel-btn {
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--bg);
		color: var(--text);
		padding: 0.15rem 0.65rem;
		font-size: 0.85rem;
		flex-shrink: 0;
	}
</style>
