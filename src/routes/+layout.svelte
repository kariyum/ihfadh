<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import '@fontsource/amiri-quran/arabic-400.css';
	import '../app.css';
	import { asset } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	import QuranSearch from '#lib/components/QuranSearch.svelte';
	import SettingsOverlay from '#lib/components/SettingsOverlay.svelte';
	import { player, quranIndexKeeper } from '#lib/quran/data.js';
	import { registerMediaSessionHandlers, syncMediaSession } from '#lib/quran/mediaSession.js';
	import { ScreenWakeLock } from '#lib/pwa/wakeLock.js';
	import { goto } from '$app/navigation';
	import {
		Bookmark,
		Layers,
		Pause,
		Play,
		Search,
		Settings,
		SkipBack,
		SkipForward,
		Square,
		Star
	} from '@lucide/svelte';
	import AyahMenu from '#lib/components/AyahMenu.svelte';
	import OptionsWheel from '#lib/components/OptionsWheel.svelte';
	import SectionSelectionBanner from '#lib/components/SectionSelectionBanner.svelte';
	import SectionsOverlay from '#lib/components/SectionsOverlay.svelte';
	import { settings } from '#lib/stores/settings.svelte.js';
	import { onMount } from 'svelte';
	import FavoritesOverlay from '#lib/components/FavoritesOverlay.svelte';
	import BookmarksOverlay from '#lib/components/BookmarksOverlay.svelte';

	const delays = [3, 2.5, 2, 1.5, 1, 0.5, 0];
	const wakeLock = new ScreenWakeLock();

	let { children }: LayoutProps = $props();
	let prefersDark = $state(
		typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
	);

	const resolvedTheme = $derived(
		settings.theme === 'system' ? (prefersDark ? 'dark' : 'light') : settings.theme
	);
	const themeColor = $derived(resolvedTheme === 'dark' ? '#1d2226' : '#efe7d6');

	onMount(() => {
		const unregisterMediaSession = registerMediaSessionHandlers(player);
		const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
		const handleColorSchemeChange = (event: MediaQueryListEvent) => {
			prefersDark = event.matches;
		};
		mediaQuery.addEventListener('change', handleColorSchemeChange);
		return () => {
			mediaQuery.removeEventListener('change', handleColorSchemeChange);
			unregisterMediaSession();
			void wakeLock.release();
		};
	});

	$effect(() => {
		if (settings.theme === 'system') {
			delete document.documentElement.dataset.theme;
		} else {
			document.documentElement.dataset.theme = settings.theme;
		}
	});

	$effect(() => {
		document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
	});

	$effect(() => {
		syncMediaSession(quranIndexKeeper, {
			currentAyah: player.currentAyah,
			startAyah: player.startAyah,
			endAyah: player.endAyah,
			duration: player.currentAyahDuration,
			position: player.currentAyahPosition,
			status: player.status,
			reciter: settings.reciter,
			artwork: {
				icon192: asset('icons/icon-192.png'),
				icon512: asset('icons/icon-512.png')
			}
		});
	});

	$effect(() => {
		const isReading = page.url.pathname.includes('/quran');
		const isReciting = player.status === 'playing' || player.status === 'loading';
		wakeLock.setActive(settings.keepScreenAwake && (isReading || isReciting));
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<header class="topbar">
	<div class="brand">
		<span class="arabic">القرآن</span>
	</div>
	<nav>
		<button
			class="menu-btn"
			aria-label="View sections"
			onclick={() => {
				goto('', {
					state: { overlay: 'sections' },
					shallow: true
				});
			}}><Layers size="22" /></button
		>
		<button
			class="menu-btn"
			aria-label="View favorites"
			onclick={() => {
				goto('', {
					state: { overlay: 'favorites' },
					shallow: true
				});
			}}><Star size="22" /></button
		>
		<button
			class="menu-btn"
			aria-label="View bookmarks"
			onclick={() => {
				goto('', {
					state: { overlay: 'bookmarks' },
					shallow: true
				});
			}}><Bookmark size="22" /></button
		>
		<button
			class="menu-btn"
			aria-label="Search surahs and verses"
			onclick={() => {
				goto('', {
					state: { overlay: 'quranSearch' },
					shallow: true
				});
			}}><Search size="22" /></button
		>
		<button
			type="button"
			class="menu-btn"
			aria-label="Settings"
			onclick={() => {
				goto('', {
					state: { overlay: 'settings' },
					shallow: true
				});
			}}
		>
			<Settings size="22" />
		</button>
	</nav>
</header>

<SectionsOverlay open={Boolean(page.state.overlay == 'sections')} />

<BookmarksOverlay open={Boolean(page.state.overlay == 'bookmarks')} />

<FavoritesOverlay open={Boolean(page.state.overlay == 'favorites')} />

<QuranSearch open={Boolean(page.state.overlay == 'quranSearch')} />

<SettingsOverlay open={Boolean(page.state.overlay == 'settings')} />

<main>
	{@render children()}
</main>

<SectionSelectionBanner />

<AyahMenu></AyahMenu>

<aside aria-label="Audio player">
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
	.surah-menu {
		--show: 'none';
		display: var(--show);
	}
	.menu-btn {
		border: unset;
		background-color: unset;
		margin: unset;
		line-height: 0;
	}
	.topbar {
		position: absolute;
		width: 100%;
		top: 0;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.75rem 1.25rem;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}

	.brand {
		font-weight: 600;
		color: var(--text);
		line-height: 0;
		margin-bottom: 0.3rem;
	}

	.brand .arabic {
		font-size: 1.4rem;
		color: var(--gold);
	}

	nav {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.nav-btn {
		border: unset;
		background-color: unset;
		padding: 0;
		color: var(--muted);
	}

	main {
		margin: 0 auto;
		height: 100dvh;
		padding: 1rem 0.2rem;
		padding-top: 3.25rem;
		overflow-y: hidden;
	}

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

	.muted {
		color: var(--muted);
		font-size: 0.9rem;
	}
</style>
