<script lang="ts">
	import { player } from '#lib/quran/data.ts';
	import { appState } from '#lib/stores/appState.svelte.js';
	import { ayahMenuState } from '#lib/stores/ayahmenu.svelte.ts';
	import { bookmarks } from '#lib/stores/bookmarks.svelte.ts';
	import { favorites } from '#lib/stores/favorites.svelte.ts';
	import { Bookmark, Play, Star } from '@lucide/svelte';

	const isFavorite = $derived(favorites.has(ayahMenuState.selectedAyah));
	const isBookmarked = $derived(bookmarks.has(ayahMenuState.selectedAyah));

	const assignFirstAyah = () => {
		if (ayahMenuState.selectedAyah) appState.setMarkedStartAyah(ayahMenuState.selectedAyah);
		ayahMenuState.hide();
	};
	const assignLastAyahAndPlay = () => {
		const firstAyah = appState.markedStartAyah;
		if (firstAyah && ayahMenuState.selectedAyah) {
			player.play(firstAyah, ayahMenuState.selectedAyah);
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

<div
	class="main"
	role="menu"
	tabindex="0"
	onpointerdown={(e) => e.stopPropagation()}
	style:--visibility={ayahMenuState.shown ? 'visible' : 'hidden'}
	style:--x={`${ayahMenuState.pos_x}px`}
	style:--y={`${ayahMenuState.pos_y}px`}
>
	<menu class="menu">
		<li>
			<div class="actions">
				<button onclick={play} aria-label="Play ayah"><Play size="16" /></button>
				<button onclick={toggleFavorite} aria-label="Favorite ayah" aria-pressed={isFavorite}>
					<Star class={{ 'filled-icon': isFavorite }} size="16" />
				</button>
				<button onclick={toggleBookmark} aria-label="Bookmark ayah" aria-pressed={isBookmarked}>
					<Bookmark class={{ 'filled-icon': isBookmarked }} size="16" />
				</button>
			</div>
		</li>
		<li><button onclick={assignFirstAyah}>Mark start ayah</button></li>
		<li><button onclick={assignLastAyahAndPlay}>Mark last ayah</button></li>
		<li>
			<button
				onclick={() => {
					if (ayahMenuState.selectedAyah) player.playSurah(ayahMenuState.selectedAyah.surahIndex);
					ayahMenuState.hide();
				}}>Loop recite surah</button
			>
		</li>
	</menu>
</div>

<style>
	.actions {
		display: flex;
		flex-wrap: nowrap;
		justify-content: start;
		align-items: start;
		gap: 1px;
		background-color: var(--border);

		button {
			width: max-content;
			line-height: 0;
			aspect-ratio: 1.2 / 1;
		}
	}
	.main {
		--x: 0px;
		--y: 0px;
		--visibility: hidden;
		position: absolute;
		top: calc(var(--y) - 100px);
		left: var(--x);
		width: max-content;
		z-index: 10;
		visibility: var(--visibility);

		transform: translate(
			min(5px, calc(100dvw - var(--x) - 100% - 5px)),
			min(5px, calc(100dvh - var(--y) - 100% - 5px))
		);
	}

	.menu {
		margin: 0;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: 5px;
		overflow: clip;

		display: flex;
		flex-direction: column;
		gap: 1px;
		background-color: var(--border);
	}

	button {
		width: 100%;
		text-align: left;
		background-color: var(--surface);
		border: none;
		padding: 0.2rem 0.5rem;
	}
</style>
