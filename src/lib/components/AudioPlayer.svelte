<script lang="ts">
	import OptionsWheel from '#lib/components/OptionsWheel.svelte';
	import { player, quranIndexKeeper } from '#lib/quran/data.js';
	import { toArabicNumeral } from '#lib/quran/format.ts';
	import { sections } from '#lib/stores/sections.svelte.ts';
	import { settings } from '#lib/stores/settings.svelte.js';
	import { resolve } from '$app/paths';
	import { Pause, Play, SkipBack, SkipForward, Square } from '@lucide/svelte';
	import { cubicOut } from 'svelte/easing';
	import { fly } from 'svelte/transition';

	const delays = [3, 2.5, 2, 1.5, 1, 0.5, 0];

	const currentSurah = $derived(
		player.currentAyah ? quranIndexKeeper.getSurah(player.currentAyah.surahIndex) : null
	);
	const currentPage = $derived(
		player.currentAyah ? quranIndexKeeper.pageForAyah(player.currentAyah) : null
	);
	const ayahSubtitle = $derived.by(() => {
		const cur = player.currentAyah;
		if (!cur) return {};
		if (
			player.startAyah &&
			player.endAyah &&
			player.startAyah.surahIndex === player.endAyah.surahIndex
		) {
			return {
				cur: toArabicNumeral(cur.index),
				start: toArabicNumeral(player.startAyah.index),
				end: toArabicNumeral(player.endAyah.index)
			};
		}
		return { cur: toArabicNumeral(cur.index) };
	});
</script>

{#if !sections.isSelecting}
	<aside aria-label="Audio player">
		<div
			class="player"
			in:fly={{ y: 80, duration: 380, easing: cubicOut }}
			out:fly={{ y: 80, duration: 320, easing: cubicOut }}
		>
			<div class="player-info">
				{#if player.currentAyah && currentSurah && currentPage}
					<a
						class="now-playing"
						href={resolve(`/quran?page=${currentPage}`)}
						aria-label="Go to reciting verse"
					>
						<div style="display: flex; flex-direction: column; ">
							<span class="arabic surah-name" style="font-size: 1.2rem;">{currentSurah.nameArabic}</span>
							<span class="ayah-meta arabic" style="margin: auto; font-size: 0.9rem;">
								آية {ayahSubtitle.cur}
							</span>
						</div>
					</a>
				{/if}
			</div>
			<div class="player-controls">
				<button
					class="btn icon"
					onclick={() => player.previous()}
					aria-label="Previous verse"
					disabled={!player.currentAyah || player.status === 'loading'}
				>
					<SkipBack />
				</button>
				<button
					class="btn icon primary"
					onclick={() => player.toggle()}
					aria-label={player.status === 'playing' ? 'Pause' : 'Play'}
					disabled={player.status === 'loading'}
				>
					{#if player.status == 'playing'}
						<Pause />
					{:else}
						<Play />
					{/if}
				</button>
				<button
					class="btn icon"
					onclick={() => player.next()}
					aria-label="Next verse"
					disabled={!player.currentAyah || player.status === 'loading'}
				>
					<SkipForward />
				</button>
			</div>
			<div class="player-extras">
				<button class="btn icon" onclick={() => player.stop()} aria-label="Stop">
					<Square />
				</button>
				<div class="delay-wheel" aria-label="Delay between replays">
					<OptionsWheel
						options={delays}
						selectedIndex={Math.max(0, delays.indexOf(settings.loopDelay))}
						format={(d) => (d === 0 ? 'Off' : `${d}s`)}
						onchange={(d) => settings.setLoopDelay(d)}
					/>
				</div>
			</div>
		</div>
		{#if player.error}
			<p class="player-error" role="alert">{player.error}</p>
		{/if}
	</aside>
{/if}

<style>
	.player {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		display: grid;
		grid-template-columns: minmax(0, calc(100% / 3)) auto minmax(0, calc(100% / 3));
		gap: 0.4rem;
		background: var(--surface);
		border-top: 1px solid var(--border);
		box-shadow: 0 -4px 16px rgb(0 0 0 / 0.06);
		padding: 0;
	}

	.player-info {
		min-width: 0;
		display: flex;
		align-items: center;
		margin: auto;
	}

	.now-playing {
		display: flex;
		flex-direction: row;
		min-width: 0;
		text-decoration: none;
		color: inherit;
		direction: rtl;
		align-items: baseline;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}

	.surah-name {
		font-size: 1rem;
		color: var(--gold);
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.ayah-meta {
		font-size: 0.78rem;
		color: var(--muted);
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.player-controls {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		padding: 1rem 0;
	}

	.player-extras {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: flex-end;
		padding-right: 0.2rem;
	}

	.delay-wheel {
		width: 3.5rem;
		--wheel-font-size: 1rem;
	}

	.player-error {
		width: 100%;
		margin: 0;
		color: #b3261e;
		font-size: 0.9rem;
		position: fixed;
		bottom: 0;
	}
</style>
