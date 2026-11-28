<script lang="ts">
	import { quranIndexKeeper, surahs } from '#lib/quran/data.js';
	import {
		buildSearchIndex,
		searchSurahs,
		searchVerses,
		type SearchIndex
	} from '#lib/quran/search.js';
	import type { Surah } from '#lib/quran/types.js';
	import { goto, replaceState } from '$app/navigation';
	import { asset, resolve } from '$app/paths';
	import { Search, X } from '@lucide/svelte';
	import { tick } from 'svelte';

	interface Props {
		open: boolean;
	}

	let { open }: Props = $props();

	let query = $state('');
	let inputEl: HTMLInputElement | undefined = $state();
	let searchIndex: SearchIndex | null = $state(null);
	let loading = $state(false);
	let loadError = $state<string | null>(null);

	let inFlightLoad: Promise<void> | null = null;

	async function ensureIndexLoaded() {
		if (searchIndex || inFlightLoad) return inFlightLoad;
		loading = true;
		loadError = null;
		inFlightLoad = (async () => {
			try {
				const res = await fetch(asset('data/quran.json'));
				if (!res.ok) {
					throw new Error(`Failed to load Quran text (${res.status})`);
				}
				const data = (await res.json()) as { surahs: Surah[] };
				searchIndex = buildSearchIndex(data.surahs, (ayah) => quranIndexKeeper.pageForAyah(ayah));
			} catch (error) {
				loadError =
					error instanceof Error ? error.message : 'Unable to load Quran text for search.';
			} finally {
				loading = false;
				inFlightLoad = null;
			}
		})();
		return inFlightLoad;
	}

	$effect(() => {
		if (open) {
			void ensureIndexLoaded();
			void tick().then(() => inputEl?.focus());
		}
	});

	const matchingSurahs = $derived(searchSurahs(surahs, query));

	const verseResults = $derived.by(() => {
		if (!searchIndex) return { matches: [], total: 0 };
		return searchVerses(searchIndex, query, 50);
	});

	function close() {
		if (history.length > 1) {
			history.back();
		} else {
			replaceState('', {});
		}
	}

	function navigateToPage(pageNumber: number) {
		void goto(resolve(`/quran?page=${pageNumber}`));
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			event.preventDefault();
			close();
		}
	}
</script>

{#if open}
	<div
		class="search-overlay"
		role="dialog"
		aria-modal="true"
		aria-label="Search surahs and verses"
		tabindex="-1"
		onkeydown={handleKeydown}
	>
		<div class="search-header">
			<div class="input-wrap">
				<Search size="18" class="search-icon" />
				<input
					bind:this={inputEl}
					class="search-input"
					type="search"
					placeholder="ابحث بجزء من الآية أو اسم السورة..."
					bind:value={query}
					aria-label="Search by part of a surah or verse"
				/>
				{#if query}
					<button
						type="button"
						class="icon-btn"
						onclick={() => {
							query = '';
							inputEl?.focus();
						}}
						aria-label="Clear search"
					>
						<X size="18" />
					</button>
				{/if}
			</div>
			<button type="button" class="close-btn" onclick={close} aria-label="Close search">
				<X size="22" />
			</button>
		</div>

		<div class="results">
			{#if loadError}
				<div class="status">
					<p class="error">{loadError}</p>
					<button type="button" class="btn" onclick={() => void ensureIndexLoaded()}>
						Retry
					</button>
				</div>
			{:else if !query.trim()}
				<p class="status muted">Type part of a verse in Arabic, or a surah name or number.</p>
			{:else if loading && matchingSurahs.length === 0}
				<p class="status muted">Loading Quran text…</p>
			{:else}
				{#if matchingSurahs.length > 0}
					<section class="group">
						<h2 class="group-title">Surahs ({matchingSurahs.length})</h2>
						<ol class="result-list">
							{#each matchingSurahs as surah (surah.number)}
								<li>
									<a
										href={resolve(`/quran?page=${surah.pageNumber}`)}
										onclick={(e) => {
											e.preventDefault();
											navigateToPage(surah.pageNumber);
										}}
									>
										<div class="surah-row">
											<span class="surah-meta">
												<span class="badge">{surah.number}</span>
												<span class="muted">p. {surah.pageNumber}</span>
											</span>
											<span class="arabic surah-name">{surah.nameArabic}</span>
										</div>
									</a>
								</li>
							{/each}
						</ol>
					</section>
				{/if}

				{#if loading}
					<p class="status muted">Loading verses…</p>
				{:else if verseResults.matches.length > 0}
					<section class="group">
						<h2 class="group-title">
							Verses ({verseResults.total})
						</h2>
						<ol class="result-list">
							{#each verseResults.matches as match (`${match.surahNumber}:${match.ayahNumber}`)}
								<li>
									<a
										href={resolve(`/quran?page=${match.pageNumber}`)}
										onclick={(e) => {
											e.preventDefault();
											navigateToPage(match.pageNumber);
										}}
									>
										<div class="verse-header">
											<span class="muted">p. {match.pageNumber}</span>
											<span class="verse-ref">
												<span class="arabic surah-label">{match.surahNameArabic}</span>
												<span class="badge">{match.ayahNumber}</span>
											</span>
										</div>
										<p class="arabic verse-text">{match.text}</p>
									</a>
								</li>
							{/each}
						</ol>
						{#if verseResults.total > verseResults.matches.length}
							<p class="status muted">
								Showing first {verseResults.matches.length} of {verseResults.total} matches — type more
								to narrow results.
							</p>
						{/if}
					</section>
				{:else if matchingSurahs.length === 0}
					<p class="status muted">No matching surah or verse for "{query.trim()}".</p>
				{/if}
			{/if}
		</div>
	</div>
{/if}

<style>
	.search-overlay {
		position: fixed;
		inset: 0;
		z-index: 20;
		display: grid;
		grid-template-rows: auto 1fr;
		background: var(--surface);
		color: var(--text);
	}

	.search-header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.65rem 0.75rem;
		border-bottom: 1px solid var(--border);
		background: var(--surface);
	}

	.input-wrap {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.45rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--bg);
		min-width: 0;
	}

	.input-wrap:focus-within {
		border-color: var(--accent);
	}

	.input-wrap :global(.search-icon) {
		color: var(--muted);
		flex-shrink: 0;
	}

	.search-input {
		flex: 1;
		min-width: 0;
		border: none;
		background: transparent;
		outline: none;
		direction: rtl;
		text-align: right;
	}

	.search-input::-webkit-search-cancel-button {
		display: none;
	}

	.icon-btn,
	.close-btn {
		border: none;
		background: transparent;
		color: var(--muted);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0.25rem;
		border-radius: 50%;
		flex-shrink: 0;
	}

	.close-btn {
		color: var(--text);
		padding: 0.4rem;
	}

	.results {
		overflow-y: auto;
		padding-bottom: 2rem;
	}

	.status {
		padding: 1.5rem 1rem;
		text-align: center;
	}

	.error {
		color: #b3261e;
		margin: 0 0 0.75rem;
	}

	.muted {
		color: var(--muted);
		font-size: 0.85rem;
	}

	.group-title {
		margin: 0;
		padding: 0.6rem 1rem;
		font-size: 0.8rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--muted);
		background: var(--bg);
		border-bottom: 1px solid var(--border);
	}

	.result-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.result-list li {
		border-bottom: 1px solid var(--border);
	}

	.result-list a {
		display: block;
		padding: 0.8rem 1rem;
		text-decoration: none;
		color: var(--text);
		background: var(--surface);
	}

	.result-list a:hover,
	.result-list a:active {
		background: var(--bg);
	}

	.surah-row,
	.verse-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
	}

	.surah-meta,
	.verse-ref {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.badge {
		display: inline-grid;
		place-items: center;
		min-width: 1.7rem;
		height: 1.7rem;
		padding: 0 0.35rem;
		border-radius: 999px;
		background: var(--accent-soft);
		color: var(--accent);
		font-weight: 600;
		font-size: 0.8rem;
	}

	.surah-name {
		font-size: 1.35rem;
		color: var(--gold);
	}

	.surah-label {
		font-size: 1.15rem;
		color: var(--gold);
	}

	.verse-text {
		margin: 0.45rem 0 0;
		font-size: 1.25rem;
		line-height: 2;
		color: var(--text);
		-webkit-user-select: text;
		user-select: text;
	}
</style>
