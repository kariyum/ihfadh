<script lang="ts">
	import { goto, replaceState } from '$app/navigation';
	import { Bookmark, Layers, Search, Settings, Star, X, type LucideIcon } from '@lucide/svelte';
	import { tick } from 'svelte';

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

	let overlayEl: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (open) {
			void tick().then(() => overlayEl?.focus());
		}
	});

	function close() {
		if (history.length > 1) {
			history.back();
		} else {
			replaceState('', {});
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape') {
			event.preventDefault();
			event.stopPropagation();
			close();
		}
	}

	function openOverlay(overlay: MenuDestination['overlay']) {
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- shallow routing keeps current URL
		void goto('', {
			state: { overlay },
			shallow: true,
			replace: true
		});
	}
</script>

<div
	bind:this={overlayEl}
	class="nav-menu-overlay fullscreen-overlay arabic"
	class:open
	dir="rtl"
	role="dialog"
	aria-modal="true"
	aria-hidden={!open}
	inert={!open}
	aria-labelledby="nav-menu-title"
	tabindex="-1"
	onkeydown={handleKeydown}
>
	<header class="overlay-header">
		<h1 id="nav-menu-title">القائمة</h1>
		<button type="button" class="close-btn" onclick={close} aria-label="إغلاق القائمة">
			<X size="22" />
		</button>
	</header>

	<nav class="menu-content" aria-label="القائمة الرئيسية">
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
</div>

<style>
	.nav-menu-overlay {
		position: fixed;
		inset: 0;
		z-index: 20;
		display: grid;
		grid-template-rows: auto 1fr;
		background: var(--bg);
		color: var(--text);
		outline: none;
	}

	.overlay-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.6rem 1rem;
		background: var(--surface);
		border-bottom: 1px solid var(--border);
	}

	.close-btn {
		border: none;
		background: transparent;
		color: var(--text);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border-radius: 50%;
		flex-shrink: 0;
	}

	h1 {
		font-size: 1.2rem;
		font-weight: 400;
		line-height: 1.2;
		margin: 0;
		transform: translateY(-0.28em);
	}

	.menu-content {
		overflow-y: auto;
		background-color: var(--surface);
	}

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
