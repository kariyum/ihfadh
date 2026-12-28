<script module lang="ts">
	import type { Ayah } from '#lib/quran/types.ts';

	const parseSVGPathElement = (p: SVGPathElement) => ({
		surah: Number(p.getAttribute('surah')),
		ayah: Number(p.getAttribute('ayah')),
		el: p
	});

	function resizeSVG(svgElement: SVGSVGElement) {
		try {
			const b = svgElement.getBBox();
			if (b.width > 0 && b.height > 0) {
				const p = Math.max(b.width, b.height) * 0.04;
				svgElement.setAttribute(
					'viewBox',
					`${b.x - p} ${b.y - p} ${b.width + p * 2} ${b.height + p * 2}`
				);
			}
		} catch {
			/* keep the declared viewBox */
		}
	}

	function addContextmenuEventListener(el: SVGPathElement, ayah: Ayah) {
		el.addEventListener('contextmenu', (event) => {
			event.preventDefault();
			ayahMenuState.select(ayah);
			ayahMenuState.showNear(event.clientX, event.clientY);
		});
	}
</script>

<script lang="ts">
	import { player } from '#lib/quran/data.js';
	import { onMount } from 'svelte';
	import { ayahMenuState } from '#lib/stores/ayahmenu.svelte.ts';
	import { sections } from '#lib/stores/sections.svelte.ts';
	import { quranSvgs } from '#lib/stores/ayahSvgs.svelte.ts';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';

	let { svgContent, applyResizing }: { svgContent: string; applyResizing: boolean } = $props();

	let container: HTMLDivElement;

	onMount(() => {
		if (!svgContent || !container) return;
		const svgElement = container.querySelector('svg');
		if (!svgElement) return;
		if (applyResizing) resizeSVG(svgElement);

		const pathElements = svgElement.querySelectorAll<SVGPathElement>('.ayahPolygon');
		const parsedPathElements = Array.from(pathElements).map(parseSVGPathElement);

		let svgsCleanup = [];
		for (const { surah, ayah, el } of parsedPathElements) {
			const current: Ayah = { surahIndex: surah, index: ayah };
			svgsCleanup.push(quranSvgs.add(current, el));
			el.addEventListener('click', (event) => {
				if (!sections.pendingStartAyah) return;
				event.stopPropagation();
				void sections.completeSelection(current).then((record) => {
					if (page.state.sectionSelection) {
						replaceState('', {});
					}
					if (record) {
						void player.play(record.start, record.end);
					}
				});
			});
			addContextmenuEventListener(el, current);
		}

		return () => {
			svgsCleanup.forEach((handler) => handler());
		};
	});
</script>

<div class="svg" bind:this={container}>
	{@html svgContent}
</div>

<style>
	:global(.ayahPolygon) {
		cursor: pointer;
		fill: var(--ayah-highlight);
		fill-opacity: 0;
	}
	:global(.ayahPolygon[data-reciting-range='true']) {
		fill: var(--ayah-range-highlight);
		fill-opacity: 1;
	}
	:global(.ayahPolygon[aria-pressed='true']) {
		fill: var(--ayah-highlight);
		fill-opacity: 1;
	}
	:global(.ayahPolygon[data-section-start='true']) {
		fill: var(--accent);
		fill-opacity: 0.28;
	}
	.svg {
		width: 100%;
		height: auto;
		scale: 1;
		color: var(--quran-text);
	}
</style>
