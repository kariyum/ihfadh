<script lang="ts">
	import { player } from '#lib/quran/data.ts';
	import { ayahMenuState } from '#lib/stores/ayahmenu.svelte.ts';
	import { bookmarks } from '#lib/stores/bookmarks.svelte.ts';
	import { favorites } from '#lib/stores/favorites.svelte.ts';
	import { sections } from '#lib/stores/sections.svelte.ts';
	import { goto } from '$app/navigation';
	import { Bookmark, Layers, Play, Repeat, Star } from '@lucide/svelte';

	const EDGE_MARGIN = 12;
	const TOP_MARGIN = 60;
	const BOTTOM_MARGIN = 88;
	const ANCHOR_GAP = 14;

	let menuWidth = $state(220);
	let menuHeight = $state(144);
	let viewportWidth = $state<number>(390);
	let viewportHeight = $state<number>(844);

	const isFavorite = $derived(favorites.has(ayahMenuState.selectedAyah));
	const isBookmarked = $derived(bookmarks.has(ayahMenuState.selectedAyah));

	const position = $derived.by(() => {
		const maxLeft = Math.max(EDGE_MARGIN, viewportWidth - menuWidth - EDGE_MARGIN);
		const left = Math.min(Math.max(ayahMenuState.anchorX - menuWidth / 2, EDGE_MARGIN), maxLeft);

		const aboveTop = ayahMenuState.anchorY - menuHeight - ANCHOR_GAP;
		const belowTop = ayahMenuState.anchorY + ANCHOR_GAP;
		const fitsAbove = aboveTop >= TOP_MARGIN;
		const placement = fitsAbove ? 'above' : 'below';
		const preferredTop = fitsAbove ? aboveTop : belowTop;

		const maxTop = Math.max(TOP_MARGIN, viewportHeight - menuHeight - BOTTOM_MARGIN);
		const top = Math.min(Math.max(preferredTop, TOP_MARGIN), maxTop);

		return { left, top, placement };
	});

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && ayahMenuState.shown) {
			event.preventDefault();
			ayahMenuState.hide();
		}
	}

	const defineSection = () => {
		if (ayahMenuState.selectedAyah) {
			sections.startSelection(ayahMenuState.selectedAyah);
			void goto('', { state: { sectionSelection: true }, shallow: true });
		}
		ayahMenuState.hide();
	};

	const play = () => {
		if (ayahMenuState.selectedAyah) player.play(ayahMenuState.selectedAyah);
		ayahMenuState.hide();
	};

	const toggleFavorite = () => {
		if (ayahMenuState.selectedAyah) void favorites.toggle(ayahMenuState.selectedAyah);
	};
	const toggleBookmark = () => {
		if (ayahMenuState.selectedAyah) void bookmarks.toggle(ayahMenuState.selectedAyah);
	};
</script>

<svelte:window
	bind:innerWidth={viewportWidth}
	bind:innerHeight={viewportHeight}
	onkeydown={handleKeydown}
/>

<div
	class="main"
	class:open={ayahMenuState.shown}
	dir="rtl"
	data-ayah-menu
	data-placement={position.placement}
	role="menu"
	aria-hidden={!ayahMenuState.shown}
	tabindex="-1"
	bind:offsetWidth={menuWidth}
	bind:offsetHeight={menuHeight}
	onpointerdown={(e) => e.stopPropagation()}
	style:left={`${position.left}px`}
	style:top={`${position.top}px`}
>
	<menu class="menu">
		<li>
			<div class="actions">
				<button type="button" onclick={play} aria-label="تشغيل الآية"><Play size="20" /></button>
				<button
					type="button"
					onclick={toggleFavorite}
					aria-label="إضافة إلى المفضلة"
					aria-pressed={isFavorite}
				>
					<Star class={{ 'filled-icon': isFavorite }} size="20" />
				</button>
				<button
					type="button"
					onclick={toggleBookmark}
					aria-label="إضافة علامة مرجعية"
					aria-pressed={isBookmarked}
				>
					<Bookmark class={{ 'filled-icon': isBookmarked }} size="20" />
				</button>
			</div>
		</li>
		<li>
			<button type="button" class="menu-item" onclick={defineSection}>
				<Layers size="18" />
				<span>تحديد مقطع</span>
			</button>
		</li>
		<li>
			<button
				type="button"
				class="menu-item"
				onclick={() => {
					if (ayahMenuState.selectedAyah) player.playSurah(ayahMenuState.selectedAyah.surahIndex);
					ayahMenuState.hide();
				}}
			>
				<Repeat size="18" />
				<span>تكرار تلاوة السورة</span>
			</button>
		</li>
	</menu>
</div>

<style>
	.main {
		position: fixed;
		min-width: 220px;
		z-index: 20;
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
		transform-origin: center bottom;
		transform: scale(0.96) translateY(4px);
		transition:
			transform 120ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 120ms ease,
			visibility 0s linear 120ms;
	}

	.main[data-placement='below'] {
		transform-origin: center top;
		transform: scale(0.96) translateY(-4px);
	}

	.main.open {
		opacity: 1;
		visibility: visible;
		pointer-events: auto;
		transform: scale(1) translateY(0);
		transition:
			transform 120ms cubic-bezier(0.22, 1, 0.36, 1),
			opacity 120ms ease,
			visibility 0s linear 0s;
	}

	.menu {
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

	.actions {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 1px;
		background-color: var(--border);

		button {
			display: flex;
			align-items: center;
			justify-content: center;
			min-height: 48px;
			padding: 0.75rem;
			line-height: 0;
		}
	}

	button {
		width: 100%;
		text-align: right;
		background-color: var(--surface);
		color: var(--text);
		border: none;
		touch-action: manipulation;
		transition: background-color 100ms ease;
	}

	button:hover,
	button:active {
		background-color: var(--accent-soft);
	}

	.menu-item {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		min-height: 46px;
		padding: 0.7rem 1rem;
		font-size: 0.95rem;
		white-space: nowrap;
	}

	@media (prefers-reduced-motion: reduce) {
		.main,
		.main.open,
		button {
			transition: none;
		}
	}
</style>
