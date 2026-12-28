<script lang="ts">
	import { placeMenu } from '#lib/components/menuPlacement.ts';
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
	let menuTarget = $state<{ section: SectionRecord; startPage: number } | null>(null);
	let menuOpen = $state(false);
	let anchorX = $state(0);
	let anchorY = $state(0);

	const sortedItems = $derived.by(() =>
		[...sections.items].sort((a, b) => b.createdAt - a.createdAt)
	);

	$effect(() => {
		if (open) {
			void tick().then(() => overlayEl?.focus());
		} else {
			closeMenu();
		}
	});

	function close() {
		if (history.length > 1) {
			history.back();
		} else {
			replaceState('', {} as App.PageState);
		}
	}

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

	function handleOverlayPointerDown(event: PointerEvent) {
		if (!menuOpen) return;
		if (event.target instanceof Element && event.target.closest('[data-section-menu]')) return;
		closeMenu();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			if (menuOpen) {
				closeMenu();
			} else {
				close();
			}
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
	onpointerdown={handleOverlayPointerDown}
>
	<header class="overlay-header arabic">
		<h1>المقاطع</h1>
		<button type="button" class="close-btn" onclick={close} aria-label="إغلاق المقاطع">
			<X size="22" />
		</button>
	</header>

	<div class="overlay-content" onscroll={() => menuOpen && closeMenu()}>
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
