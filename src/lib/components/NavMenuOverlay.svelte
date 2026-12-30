<script lang="ts">
	import Overlay from '#lib/components/Overlay.svelte';
	import { goto } from '$app/navigation';
	import {
		Bookmark,
		Layers,
		Search,
		Settings,
		Star,
		type LucideIcon
	} from '@lucide/svelte';

	interface Props {
		open: boolean;
	}

	type MenuDestination = {
		overlay: Exclude<NonNullable<App.PageState['overlay']>, 'menu'>;
		label: string;
		icon: LucideIcon;
	};

	const destinations: MenuDestination[] = [
		{ overlay: 'quranSearch', label: 'ابحث', icon: Search },
		{ overlay: 'sections', label: 'المقاطع', icon: Layers },
		{ overlay: 'favorites', label: 'المفضلة', icon: Star },
		{ overlay: 'bookmarks', label: 'العلامات المرجعية', icon: Bookmark },
		{ overlay: 'settings', label: 'الإعدادات', icon: Settings }
	];

	let { open }: Props = $props();

	function openOverlay(overlay: MenuDestination['overlay']) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- shallow routing keeps current URL
		void goto('', {
			state: { overlay },
			shallow: true,
			replace: true
		});
	}
</script>

<Overlay {open} title="القائمة">
	<nav class="arabic" dir="rtl" aria-label="القائمة الرئيسية">
		<ul class="menu-list">
			{#each destinations as item (item.overlay)}
				<li>
					<button type="button" class="menu-item" onclick={() => openOverlay(item.overlay)}>
						<item.icon size="20" />
						<span>{item.label}</span>
					</button>
				</li>
			{/each}
		</ul>
	</nav>
</Overlay>

<style>
	.menu-list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
		background-color: var(--border);
		border-radius: 5px;
		overflow: hidden;
	}

	.menu-item {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 48px;
		padding: 0.75rem 1rem;
		background: var(--surface);
		color: var(--text);
		border: none;
		text-align: right;
		touch-action: manipulation;
		transition: background-color 100ms ease;
	}

	.menu-item :global(svg) {
		flex-shrink: 0;
	}

	.menu-item span {
		line-height: 1.2;
		transform: translateY(-0.28em);
	}

	.menu-item:hover,
	.menu-item:active {
		background: var(--accent-soft);
	}

	@media (prefers-reduced-motion: reduce) {
		.menu-item {
			transition: none;
		}
	}
</style>
