<script lang="ts">
	import { quranIndexKeeper } from '#lib/quran/data.ts';
	import { toArabicNumeral } from '#lib/quran/format.ts';
	import type { Ayah } from '#lib/quran/types.ts';
	import { searchIndex } from '#lib/stores/searchIndex.svelte.ts';
	import { replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Trash2, X } from '@lucide/svelte';
	import { tick } from 'svelte';

	type SavedAyah = Ayah & {
		createdAt: number;
	};

	interface Props {
		open: boolean;
		title: string;
		emptyMessage: string;
		removeLabel: string;
		items: SavedAyah[];
		loaded: boolean;
		onRemove: (ayah: Ayah) => void | Promise<void>;
	}

	let { open, title, emptyMessage, removeLabel, items, loaded, onRemove }: Props = $props();

	let overlayEl: HTMLDivElement | undefined = $state();

	const sortedItems = $derived.by(() => [...items].sort((a, b) => b.createdAt - a.createdAt));

	$effect(() => {
		if (open) {
			void searchIndex.load();
			void tick().then(() => overlayEl?.focus());
		}
	});

	function close() {
		if (history.length > 1) {
			history.back();
		} else {
			replaceState('', {} as App.PageState);
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		}
	}
</script>

<div
	bind:this={overlayEl}
	class="saved-overlay fullscreen-overlay"
	class:open
	role="dialog"
	aria-modal="true"
	aria-hidden={!open}
	inert={!open}
	aria-label={title}
	tabindex="-1"
	onkeydown={handleKeydown}
>
	<header class="overlay-header arabic">
		<h1>{title}</h1>
		<button type="button" class="close-btn" onclick={close} aria-label="إغلاق {title}">
			<X size="22" />
		</button>
	</header>

	<div class="overlay-content">
		{#if !loaded || (sortedItems.length > 0 && searchIndex.loading && !searchIndex.loaded)}
			<p class="status muted">جارٍ التحميل...</p>
		{:else if sortedItems.length === 0}
			<p class="status muted">{emptyMessage}</p>
		{:else if searchIndex.error && !searchIndex.loaded}
			<div class="status">
				<p class="error">{searchIndex.error}</p>
				<button type="button" class="btn" onclick={() => void searchIndex.load()}>
					إعادة المحاولة
				</button>
			</div>
		{:else}
			<ol class="verse-list">
				{#each sortedItems as item (`${item.surahIndex}:${item.index}`)}
					{@const verse = searchIndex.getVerse(item)}
					{@const pageNumber = verse?.pageNumber ?? quranIndexKeeper.pageForAyah(item)}
					<li>
						<div class="verse-card">
							<a class="verse-link" href={resolve(`/quran?page=${pageNumber}`)}>
								<div class="verse-header">
									<span class="verse-ref">
										<span class="arabic surah-label">
											{verse?.surahNameArabic ?? `سورة ${toArabicNumeral(item.surahIndex)}`}
										</span>
										<span class="arabic badge">آية {toArabicNumeral(item.index)}</span>
									</span>
									<span class="surah-page">ص {toArabicNumeral(pageNumber)}</span>
								</div>
								{#if verse}
									<p class="arabic verse-text">{verse.text}</p>
								{/if}
							</a>
							<button
								type="button"
								class="remove-btn"
								aria-label={removeLabel}
								onclick={() => void onRemove(item)}
							>
								<Trash2 size="18" />
							</button>
						</div>
					</li>
				{/each}
			</ol>
		{/if}
	</div>
</div>

<style>
	.saved-overlay {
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

	.overlay-content {
		overflow-y: auto;
		padding-bottom: 2rem;
	}

	.status {
		padding: 1.5rem 1rem;
		text-align: center;
		direction: rtl;
	}

	.error {
		color: #b3261e;
		margin: 0 0 0.75rem;
	}

	.muted {
		color: var(--muted);
		font-size: 0.9rem;
	}

	.verse-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.verse-list li {
		border-bottom: 1px solid var(--border);
	}

	.verse-card {
		display: flex;
		align-items: stretch;
		background: var(--surface);
	}

	.verse-link {
		flex: 1;
		min-width: 0;
		display: block;
		padding: 0.8rem 1rem;
		text-decoration: none;
		color: var(--text);
	}

	.verse-link:hover,
	.verse-link:active {
		background: var(--bg);
	}

	.remove-btn {
		border: none;
		border-inline-start: 1px solid var(--border);
		background: transparent;
		color: var(--muted);
		padding: 0 0.9rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		cursor: pointer;
	}

	.remove-btn:hover,
	.remove-btn:active {
		color: #b3261e;
		background: var(--bg);
	}

	.verse-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		direction: rtl;
	}

	.verse-ref {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-width: 0;
	}

	.surah-label {
		font-size: 1.15rem;
		color: var(--gold);
	}

	.badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		color: var(--muted);
		font-weight: 600;
		font-size: 0.9rem;
		white-space: nowrap;
	}

	.surah-page {
		color: var(--muted);
		font-size: 0.82rem;
		white-space: nowrap;
		flex-shrink: 0;
	}

	.verse-text {
		margin: 0.45rem 0 0;
		font-size: 1.25rem;
		line-height: 2;
		color: var(--text);
		direction: rtl;
		text-align: right;
		-webkit-user-select: text;
		user-select: text;
	}
</style>
