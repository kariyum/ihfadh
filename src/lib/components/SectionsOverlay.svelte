<script lang="ts">
	import { player, quranIndexKeeper } from '#lib/quran/data.ts';
	import { toArabicNumeral } from '#lib/quran/format.ts';
	import type { SectionRecord } from '#lib/repositories/index.ts';
	import { sections } from '#lib/stores/sections.svelte.ts';
	import { goto, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Play, Trash2, X } from '@lucide/svelte';
	import { tick } from 'svelte';

	interface Props {
		open: boolean;
	}

	let { open }: Props = $props();

	let overlayEl: HTMLDivElement | undefined = $state();

	const sortedItems = $derived.by(() =>
		[...sections.items].sort((a, b) => b.createdAt - a.createdAt)
	);

	$effect(() => {
		if (open) {
			void tick().then(() => overlayEl?.focus());
		}
	});

	function close() {
		if (history.length > 1) {
			history.back();
		} else {
			replaceState('', {} as App.PageState);
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		}
	}

	function surahLabel(surahIndex: number): string {
		return (
			quranIndexKeeper.getSurah(surahIndex)?.nameArabic ?? `سورة ${toArabicNumeral(surahIndex)}`
		);
	}

	function formatSectionLabel(section: SectionRecord): string {
		const { start, end } = section;
		const startSurah = surahLabel(start.surahIndex);
		if (start.surahIndex === end.surahIndex) {
			if (start.index === end.index) {
				return `${startSurah} ${toArabicNumeral(start.index)}`;
			}
			return `${startSurah} ${toArabicNumeral(start.index)}–${toArabicNumeral(end.index)}`;
		}
		const endSurah = surahLabel(end.surahIndex);
		return `${startSurah} ${toArabicNumeral(start.index)} – ${endSurah} ${toArabicNumeral(end.index)}`;
	}

	function formatPageRange(startPage: number, endPage: number): string {
		if (startPage === endPage) {
			return `ص ${toArabicNumeral(startPage)}`;
		}
		return `ص ${toArabicNumeral(startPage)}–${toArabicNumeral(endPage)}`;
	}

	function loadSection(event: MouseEvent, section: SectionRecord, startPage: number) {
		event.preventDefault();
		void player.load(section.start, section.end);
		void goto(resolve(`/quran?page=${startPage}`));
	}

	function playSection(section: SectionRecord, startPage: number) {
		void player.play(section.start, section.end);
		void goto(resolve(`/quran?page=${startPage}`));
	}
</script>

<div
	bind:this={overlayEl}
	class="sections-overlay fullscreen-overlay"
	class:open
	role="dialog"
	aria-modal="true"
	aria-hidden={!open}
	inert={!open}
	aria-label="المقاطع"
	tabindex="-1"
	onkeydown={handleKeydown}
>
	<header class="overlay-header arabic">
		<h1>المقاطع</h1>
		<button type="button" class="close-btn" onclick={close} aria-label="إغلاق المقاطع">
			<X size="22" />
		</button>
	</header>

	<div class="overlay-content">
		{#if !sections.loaded}
			<p class="status muted">جارٍ التحميل...</p>
		{:else if sortedItems.length === 0}
			<p class="status muted">لا توجد مقاطع محفوظة</p>
		{:else}
			<ol class="section-list">
				{#each sortedItems as item (item.id)}
					{@const startPage = quranIndexKeeper.pageForAyah(item.start)}
					{@const endPage = quranIndexKeeper.pageForAyah(item.end)}
					<li>
						<div class="section-card">
							<a
								class="section-link"
								href={resolve(`/quran?page=${startPage}`)}
								onclick={(event) => loadSection(event, item, startPage)}
							>
								<div class="section-header">
									<span class="arabic section-label">{formatSectionLabel(item)}</span>
									<span class="section-page">{formatPageRange(startPage, endPage)}</span>
								</div>
							</a>
							<button
								type="button"
								class="action-btn play-btn"
								aria-label="تشغيل المقطع"
								onclick={() => playSection(item, startPage)}
							>
								<Play size="18" />
							</button>
							<button
								type="button"
								class="action-btn remove-btn"
								aria-label="حذف المقطع"
								onclick={() => void sections.remove(item.id)}
							>
								<Trash2 size="18" />
							</button>
						</div>
					</li>
				{/each}
			</ol>
		{/if}
	</div>
</div>

<style>
	.sections-overlay {
		position: fixed;
		inset: 0;
		z-index: 20;
		display: grid;
		grid-template-rows: auto 1fr;
		background: var(--surface);
		color: var(--text);
		outline: none;
	}

	.overlay-header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.6rem 1rem;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
		justify-content: space-between;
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

	.overlay-content {
		overflow-y: auto;
		padding-bottom: 2rem;
	}

	.status {
		padding: 1.5rem 1rem;
		text-align: center;
		direction: rtl;
	}

	.muted {
		color: var(--muted);
		font-size: 0.9rem;
	}

	.section-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.section-list li {
		border-bottom: 1px solid var(--border);
	}

	.section-card {
		display: flex;
		align-items: stretch;
		background: var(--surface);
	}

	.section-link {
		flex: 1;
		min-width: 0;
		display: block;
		padding: 0.85rem 1rem;
		text-decoration: none;
		color: var(--text);
	}

	.section-link:hover,
	.section-link:active {
		background: var(--bg);
	}

	.section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		direction: rtl;
	}

	.section-label {
		font-size: 1.15rem;
		color: var(--gold);
	}

	.section-page {
		color: var(--muted);
		font-size: 0.82rem;
		white-space: nowrap;
		flex-shrink: 0;
	}

	.action-btn {
		border: none;
		border-inline-start: 1px solid var(--border);
		background: transparent;
		color: var(--muted);
		padding: 0 0.9rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		cursor: pointer;
	}

	.play-btn:hover,
	.play-btn:active {
		color: var(--accent);
		background: var(--bg);
	}

	.remove-btn:hover,
	.remove-btn:active {
		color: #b3261e;
		background: var(--bg);
	}
</style>
