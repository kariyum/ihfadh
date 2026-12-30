<script lang="ts">
	import { placeMenu } from '#lib/components/menuPlacement.ts';
	import Overlay from '#lib/components/Overlay.svelte';
	import { player, quranIndexKeeper } from '#lib/quran/data.ts';
	import { toArabicNumeral } from '#lib/quran/format.ts';
	import type { SectionRecord } from '#lib/repositories/index.ts';
	import { sections } from '#lib/stores/sections.svelte.ts';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Play, Trash2 } from '@lucide/svelte';

	interface Props {
		open: boolean;
	}

	let { open }: Props = $props();

	let menuTarget = $state<{ section: SectionRecord; startPage: number } | null>(null);
	let menuOpen = $state(false);
	let anchorX = $state(0);
	let anchorY = $state(0);

	const sortedItems = $derived.by(() =>
		[...sections.items].sort((a, b) => b.createdAt - a.createdAt)
	);

	$effect(() => {
		if (!open) {
			closeMenu();
		}
	});

	function openMenu(section: SectionRecord, startPage: number, clientX: number, clientY: number) {
		menuTarget = { section, startPage };
		anchorX = clientX;
		anchorY = clientY;
		menuOpen = true;
	}

	function closeMenu() {
		menuOpen = false;
	}

	function handleRowContextMenu(event: MouseEvent, section: SectionRecord, startPage: number) {
		event.preventDefault();
		openMenu(section, startPage, event.clientX, event.clientY);
	}

	function handleWindowPointerDown(event: PointerEvent) {
		if (!menuOpen) return;
		if (event.target instanceof Element && event.target.closest('[data-section-menu]')) return;
		closeMenu();
	}

	function handleWindowKeydownCapture(event: KeyboardEvent) {
		if (open && menuOpen && event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			closeMenu();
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

	function handlePlay() {
		if (!menuTarget) return;
		const { section, startPage } = menuTarget;
		closeMenu();
		void player.play(section.start, section.end);
		void goto(resolve(`/quran?page=${startPage}`));
	}

	function handleDelete() {
		if (!menuTarget) return;
		const { section } = menuTarget;
		closeMenu();
		void sections.remove(section.id);
	}
</script>

<svelte:window
	onkeydowncapture={handleWindowKeydownCapture}
	onpointerdown={handleWindowPointerDown}
	onscrollcapture={() => menuOpen && closeMenu()}
/>

<Overlay {open} title="المقاطع">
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
						<div
							class="section-card"
							class:selected={menuOpen && menuTarget?.section.id === item.id}
						>
							<a
								class="section-link"
								href={resolve(`/quran?page=${startPage}`)}
								onclick={(event) => loadSection(event, item, startPage)}
								oncontextmenu={(event) => handleRowContextMenu(event, item, startPage)}
							>
								<div class="section-header">
									<span class="arabic section-label">{formatSectionLabel(item)}</span>
									<span class="section-page">{formatPageRange(startPage, endPage)}</span>
								</div>
							</a>
						</div>
					</li>
				{/each}
			</ol>
		{/if}
	</div>

	<div
		class="context-menu"
		class:open={menuOpen}
		dir="rtl"
		data-section-menu
		role="menu"
		aria-hidden={!menuOpen}
		inert={!menuOpen}
		tabindex="-1"
		{@attach placeMenu({ anchorX, anchorY, bottomMargin: 24 })}
		onpointerdown={(event) => event.stopPropagation()}
	>
		<menu class="menu-list">
			<li>
				<button type="button" role="menuitem" class="menu-item" onclick={handlePlay}>
					<Play size="18" />
					<span class="arabic shift-up">تشغيل المقطع</span>
				</button>
			</li>
			<li>
				<button type="button" role="menuitem" class="menu-item danger" onclick={handleDelete}>
					<Trash2 size="18" />
					<span class="arabic shift-up">حذف المقطع</span>
				</button>
			</li>
		</menu>
	</div>
</Overlay>

<style>
	.overlay-content {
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
		transition: background-color 100ms ease;
	}

	.section-card.selected {
		background: var(--accent-soft);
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

	.context-menu {
		position: fixed;
		min-width: 190px;
		z-index: 30;
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
		transform-origin: center top;
		transform: scale(0.96) translateY(-4px);
		transition:
			transform 120ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 120ms ease,
			visibility 0s linear 120ms;
	}

	.context-menu:global([data-placement='above']) {
		transform-origin: center bottom;
		transform: scale(0.96) translateY(4px);
	}

	.context-menu.open {
		opacity: 1;
		visibility: visible;
		pointer-events: auto;
		transform: scale(1) translateY(0);
		transition:
			transform 120ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 120ms ease,
			visibility 0s linear 0s;
	}

	.menu-list {
		list-style: none;
		margin: 0;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: 14px;
		overflow: clip;
		box-shadow: 0 10px 28px rgb(0 0 0 / 0.18);
		display: flex;
		flex-direction: column;
		gap: 1px;
		background-color: var(--border);
	}

	.menu-item {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 0.65rem;
		min-height: 46px;
		padding: 0.7rem 1rem;
		font-size: 0.95rem;
		white-space: nowrap;
		text-align: right;
		background-color: var(--surface);
		color: var(--text);
		border: none;
		touch-action: manipulation;
		transition: background-color 100ms ease;
	}

	.menu-item:hover,
	.menu-item:active {
		background-color: var(--accent-soft);
	}

	.menu-item.danger:hover,
	.menu-item.danger:active {
		color: #b3261e;
	}

	@media (prefers-reduced-motion: reduce) {
		.section-card,
		.context-menu,
		.context-menu.open,
		.menu-item {
			transition: none;
		}
	}
</style>
