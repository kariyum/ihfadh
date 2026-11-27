<script lang="ts">
	import QuranPage from '#lib/components/QuranPage.svelte';
	import { player, quranIndexKeeper } from '#lib/quran/data.js';
	import { appState, clampPage, PAGE_COUNT } from '#lib/stores/appState.svelte.js';
	import { settings } from '#lib/stores/settings.svelte.js';
	import { goto } from '$app/navigation';
	import { asset, resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';

	async function fetchQuranPage(page: number) {
		const pageNumber = (page + 1).toString().padStart(3, '0');
		const res = await fetch(
			asset(`/hafs-svg/svg/${pageNumber}.svg` as Parameters<typeof asset>[0])
		);

		if (!res.ok) {
			throw new Error(`SVG icon "${pageNumber}" not found (${res.status})`);
		}

		let svgContent = await res.text();
		if (!svgContent.includes('<svg')) {
			throw new Error(`Invalid SVG content for page "${pageNumber}"`);
		}
		svgContent = svgContent.replace(/fill="[^"]*"/g, 'fill="currentColor"'); // TODO pre-process them instead

		return svgContent;
	}

	let pageNumber = $derived.by(() => {
		const pageParam = page.url.searchParams.get('page');
		if (pageParam === null) {
			return appState.lastPage - 1;
		}
		const parsed = Number(pageParam);
		if (isNaN(parsed)) {
			return appState.lastPage - 1;
		}
		return clampPage(parsed) - 1;
	});

	$effect(() => {
		let pageIndex = pageNumber;
		untrack(() => {
			if (pageIndex != pageIndexInView) {
				pageElements[pageIndex]?.scrollIntoView({ behavior: 'instant' });
			}
		});
	});

	let pages: string[] = $state(new Array(PAGE_COUNT));
	let pageElements: HTMLDivElement[] = $state([]);
	let pageIndexInView: number = $state(untrack(() => pageNumber));

	let containerElement: HTMLDivElement;

	function onScollIntoView(index: number) {
		return (node: HTMLElement) => {
			const observer = new IntersectionObserver(
				(entries) => {
					entries.forEach((entry) => {
						if (entry.isIntersecting) {
							pageIndexInView = index;
						}
					});
				},
				{
					root: containerElement,
					threshold: 0.6
				}
			);

			observer.observe(node);

			return () => {
				observer.disconnect();
			};
		};
	}

	onMount(() => {
		const targetIndex = pageNumber;
		pageElements[targetIndex]?.scrollIntoView({ behavior: 'instant' });
		const targetPage = targetIndex + 1;
		if (page.url.searchParams.get('page') !== String(targetPage)) {
			void goto(resolve(`/quran?page=${targetPage}`), { persistState: true, replaceState: true });
		}

		const unsubscribeRecite = player.onRecite((_previousAyah, nextAyah) => {
			if (!nextAyah || !settings.autoPageTurn) return;
			const ayahPageIndex = quranIndexKeeper.pageForAyah(nextAyah) - 1;
			if (ayahPageIndex === pageIndexInView) return;

			fetchAround(ayahPageIndex);
			const behavior = Math.abs(ayahPageIndex - pageIndexInView) === 1 ? 'smooth' : 'instant';
			pageElements[ayahPageIndex]?.scrollIntoView({ behavior });
		});

		const handleResume = () => {
			if (document.visibilityState === 'visible') {
				void fetchAround(pageIndexInView);
			}
		};
		const handleOnline = () => {
			void fetchAround(pageIndexInView);
		};
		document.addEventListener('visibilitychange', handleResume);
		window.addEventListener('online', handleOnline);

		return () => {
			unsubscribeRecite();
			document.removeEventListener('visibilitychange', handleResume);
			window.removeEventListener('online', handleOnline);
		};
	});

	$effect(() => {
		let index = pageIndexInView;
		const oneBasedPage = index + 1;
		appState.setLastPage(oneBasedPage);
		goto(resolve(`/quran?page=${oneBasedPage}`), { persistState: true, replaceState: true });
		untrack(() => {
			fetchAround(index);
		});
	});

	async function fetchAround(pageIndex: number) {
		fetchAndAssignPage(pageIndex);
		fetchAhead(pageIndex);
		return;
	}

	const inFlightPages: Record<number, boolean> = {};

	function fetchAndAssignPage(pageIndex: number) {
		if (
			0 <= pageIndex &&
			pageIndex < PAGE_COUNT &&
			(!pages[pageIndex] || pages[pageIndex].length == 0) &&
			!inFlightPages[pageIndex]
		) {
			inFlightPages[pageIndex] = true;
			fetchQuranPage(pageIndex)
				.then((value) => {
					pages[pageIndex] = value;
				})
				.catch((error) => {
					console.error(error);
				})
				.finally(() => {
					delete inFlightPages[pageIndex];
				});
		}
	}

	async function fetchAhead(pageIndex: number) {
		for (const i of [1, 2]) {
			fetchAndAssignPage(pageIndex + i);
			fetchAndAssignPage(pageIndex - i);
		}

		clearOutside(pageIndex);
	}

	async function clearOutside(pageIndex: number) {
		if (0 <= pageIndex - 3) {
			pages[pageIndex - 3] = '';
		}

		if (pageIndex + 3 < PAGE_COUNT) {
			pages[pageIndex + 3] = '';
		}
	}
</script>

<div class="container" bind:this={containerElement}>
	{#each pages as svgContent, index (index)}
		<div class="page" {@attach onScollIntoView(index)} bind:this={pageElements[index]}>
			{#if svgContent && svgContent.length}
				<QuranPage {svgContent} applyResizing={index == 0 || index == 1}></QuranPage>
			{/if}
		</div>
	{/each}
</div>

<style>
	.container {
		display: flex;
		gap: 1rem;
		flex-direction: row-reverse;
		overflow-x: auto;
		overflow-y: hidden;
		height: 100%;
		width: 100%;

		scroll-snap-type: x mandatory;
		scroll-behavior: smooth;

		&::-webkit-scrollbar {
			display: none;
		}
	}

	.page {
		display: block;
		min-width: 100%;
		scroll-snap-align: center;
		scroll-snap-stop: always;
	}
</style>
