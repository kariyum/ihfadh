<script lang="ts">
	import OptionsWheel from '#lib/components/OptionsWheel.svelte';
	import { player } from '#lib/quran/data.js';
	import { sections } from '#lib/stores/sections.svelte.ts';
	import { settings } from '#lib/stores/settings.svelte.js';
	import { Pause, Play, SkipBack, SkipForward, Square } from '@lucide/svelte';

	const delays = [3, 2.5, 2, 1.5, 1, 0.5, 0];
	let visible = $derived(sections.isSelecting);
</script>

<aside aria-label="Audio player" style:visibility={visible ? 'hidden' : 'visible' }>
	<div class="player">
		<div></div>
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
		padding: 1rem 0;
	}

	.player-controls {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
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
