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
	import { toArabicNumeral } from '#lib/quran/format.ts';
	import { registerMediaSessionHandlers, syncMediaSession } from '#lib/quran/mediaSession.js';
	import { appState } from '#lib/stores/appState.svelte.js';
	import { ScreenWakeLock } from '#lib/pwa/wakeLock.js';
	import { goto } from '$app/navigation';
	import { Bookmark, Layers, Search, Settings, Star } from '@lucide/svelte';
	import AudioPlayer from '#lib/components/AudioPlayer.svelte';
	import AyahMenu from '#lib/components/AyahMenu.svelte';
	import SectionSelectionBanner from '#lib/components/SectionSelectionBanner.svelte';
	import SectionsOverlay from '#lib/components/SectionsOverlay.svelte';
	import { settings } from '#lib/stores/settings.svelte.js';
	import { onMount } from 'svelte';
	import FavoritesOverlay from '#lib/components/FavoritesOverlay.svelte';
	import BookmarksOverlay from '#lib/components/BookmarksOverlay.svelte';

	const wakeLock = new ScreenWakeLock();

	let { children }: LayoutProps = $props();
	let prefersDark = $state(
		typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
	);

	const resolvedTheme = $derived(
		settings.theme === 'system' ? (prefersDark ? 'dark' : 'light') : settings.theme
	);
	const themeColor = $derived(resolvedTheme === 'dark' ? '#1d2226' : '#efe7d6');
	const readingSurah = $derived(
		page.url.pathname.includes('/quran') ? quranIndexKeeper.surahForPage(appState.lastPage) : null
	);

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
	<div class="brand" dir="rtl">
		{#if readingSurah}
			<span class="arabic">{readingSurah.nameArabic}</span>
			<span class="page-badge">ص {toArabicNumeral(appState.lastPage)}</span>
		{:else}
			<span class="arabic">القرآن</span>
		{/if}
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

<AudioPlayer />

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
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}

	.brand {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
		min-width: 0;
		color: var(--text);
		margin: 0 auto;
		margin-bottom: 0.3rem;
	}

	.brand .arabic {
		color: var(--gold);
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.page-badge {
		font-size: 0.82rem;
		font-weight: 400;
		color: var(--muted);
		white-space: nowrap;
	}

	nav {
		display: flex;
		align-items: center;
		gap: 1rem;
		
		padding: 0.75rem 0rem;
		padding-right: 1rem;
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

	.muted {
		color: var(--muted);
		font-size: 0.9rem;
	}
</style>
