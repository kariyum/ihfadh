<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import '@fontsource/amiri-quran/arabic-400.css';
	import '../app.css';
	import { asset } from '$app/paths';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';
	import QuranSearch from '#lib/components/QuranSearch.svelte';
	import SettingsOverlay from '#lib/components/SettingsOverlay.svelte';
	import { player, quranIndexKeeper, pageJuz } from '#lib/quran/data.js';
	import { toArabicNumeral } from '#lib/quran/format.ts';
	import { registerMediaSessionHandlers, syncMediaSession } from '#lib/quran/mediaSession.js';
	import { appState, parsePageParam } from '#lib/stores/appState.svelte.js';
	import { ScreenWakeLock } from '#lib/pwa/wakeLock.js';
	import { goto } from '$app/navigation';
	import { Menu } from '@lucide/svelte';
	import AudioPlayer from '#lib/components/AudioPlayer.svelte';
	import AyahMenu from '#lib/components/AyahMenu.svelte';
	import NavMenuOverlay from '#lib/components/NavMenuOverlay.svelte';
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
	const juzNumber = $derived.by(() => {
		const pageNumber = parsePageParam(page.url.searchParams.get('page'));
		return pageJuz.at(pageNumber);
	});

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
	<div class="juz arabic stack" dir="rtl">
		{#if juzNumber !== undefined}
			<div style="font-size: 1rem;">
				<span>الجزء</span>
				<span>{toArabicNumeral(juzNumber)}</span>
			</div>
			<span class="page-badge" style="font-size: 0.8rem; margin: auto;">ص {toArabicNumeral(appState.lastPage)}</span>
		{/if}
	</div>
	<div class="brand arabic" dir="rtl">
		{#if readingSurah}
			<span class="arabic larger-font">{readingSurah.nameArabic}</span>
		{:else}
			<span class="arabic">القرآن</span>
		{/if}
	</div>
	<nav>
		<button
			type="button"
			class="menu-btn"
			aria-label="Open menu"
			onclick={() => {
				// eslint-disable-next-line svelte/no-navigation-without-resolve -- shallow routing keeps current URL
				goto('', {
					state: { overlay: 'menu' },
					shallow: true
				});
			}}
		>
			<Menu size="22" />
		</button>
	</nav>
</header>

<NavMenuOverlay open={Boolean(page.state.overlay == 'menu')} />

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
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}

	.juz {
		justify-self: start;
		display: inline-flex;
		align-items: baseline;
		gap: 0.25rem;
		padding-left: 1rem;
		margin-bottom: 0.25rem;
		font-size: 0.85rem;
		color: var(--muted);
		white-space: nowrap;
		font-size: 1.2rem;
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
		justify-self: end;
		display: flex;
		align-items: center;
		gap: 1rem;

		padding: 0.75rem 0rem;
		padding-right: 1rem;
	}

	main {
		margin: 0 auto;
		height: 100dvh;
		padding: 1rem 0.2rem;
		padding-top: 3.25rem;
		overflow-y: hidden;
	}

	.larger-font {
		font-size: 1.2rem;
	}
	.stack {
		display: flex;
		flex-direction: column;
		gap: 0;
	}
</style>
