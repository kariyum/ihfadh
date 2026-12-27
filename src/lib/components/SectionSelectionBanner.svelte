<script lang="ts">
	import { quranIndexKeeper } from '#lib/quran/data.ts';
	import { toArabicNumeral } from '#lib/quran/format.ts';
	import { sections } from '#lib/stores/sections.svelte.ts';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import { cubicOut } from 'svelte/easing';
	import { fly } from 'svelte/transition';

	const startAyah = $derived(sections.pendingStartAyah);
	const startLabel = $derived.by(() => {
		if (!startAyah) return '';
		const surahName =
			quranIndexKeeper.getSurah(startAyah.surahIndex)?.nameArabic ??
			`سورة ${toArabicNumeral(startAyah.surahIndex)}`;
		return `${surahName} آية ${toArabicNumeral(startAyah.index)}`;
	});

	function cancel() {
		sections.cancelSelection();
		if (page.state.sectionSelection) {
			if (history.length > 1) {
				history.back();
			} else {
				replaceState('', {});
			}
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && sections.isSelecting) {
			event.preventDefault();
			cancel();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if startAyah}
	<div
		class="selection-banner"
		role="status"
		aria-live="polite"
		in:fly={{ y: 64, duration: 380, easing: cubicOut }}
		out:fly={{ y: 64, duration: 320, easing: cubicOut }}
	>
		<div class="banner-text">
			<span class="arabic start-ref">{startLabel}</span>
			<span class="prompt">اختر آية النهاية</span>
		</div>
		<button type="button" class="cancel-btn" onclick={cancel}>
			إلغاء
		</button>
	</div>
{/if}

<style>
	.selection-banner {
		position: fixed;
		bottom: 1.5rem;
		left: 0;
		right: 0;
		margin-inline: auto;
		width: fit-content;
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
