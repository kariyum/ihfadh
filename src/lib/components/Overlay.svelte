<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { X } from '@lucide/svelte';
	import { tick, type Snippet } from 'svelte';

	interface Props {
		open: boolean;
		title: string;
		header?: Snippet<[close: () => void]>;
		children?: Snippet;
	}

	let { open, title, header, children }: Props = $props();

	const titleId = $props.id();
	let overlayEl: HTMLDivElement | undefined = $state();

	$effect(() => {
		if (open) {
			void tick().then(() => {
				if (!overlayEl?.contains(document.activeElement)) {
					overlayEl?.focus();
				}
			});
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
</script>

<div
	bind:this={overlayEl}
	class="overlay fullscreen-overlay"
	class:open
	role="dialog"
	aria-modal="true"
	aria-hidden={!open}
	inert={!open}
	aria-label={header ? title : undefined}
	aria-labelledby={header ? undefined : titleId}
	tabindex="-1"
	onkeydown={handleKeydown}
>
	{#if header}
		{@render header(close)}
	{:else}
		<header class="overlay-header arabic">
			<h1 id={titleId}>{title}</h1>
			<button type="button" class="close-btn" onclick={close} aria-label="إغلاق {title}">
				<X size="22" />
			</button>
		</header>
	{/if}

	<div class="overlay-body">
		{@render children?.()}
	</div>
</div>

<style>
	.overlay {
		position: fixed;
		inset: 0;
		z-index: 20;
		display: grid;
		grid-template-rows: auto 1fr;
		background: var(--surface);
		color: var(--text);
		outline: none;
	}

	.overlay-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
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

	.overlay-body {
		overflow-y: auto;
		min-height: 0;
	}
</style>
