<script lang="ts">
	import { quranIndexKeeper, surahs } from '#lib/quran/data.js';
	import { toArabicNumeral } from '#lib/quran/format.js';
	import {
		buildSearchIndex,
		searchSurahs,
		searchVerses,
		type SearchIndex
	} from '#lib/quran/search.js';
	import type { Surah } from '#lib/quran/types.js';
	import { goto, replaceState } from '$app/navigation';
	import { asset, resolve } from '$app/paths';
	import { X } from '@lucide/svelte';
	import { tick } from 'svelte';

	function formatAyahCount(count: number): string {
		const mod100 = count % 100;
		const unit = mod100 >= 3 && mod100 <= 10 ? 'آيات' : 'آية';
		return `${toArabicNumeral(count)} ${unit}`;
	}

	function toggleSearchFilter(target: SearchFilter) {
		if (searchFilter == target) {
			searchFilter = 'both';
			return;
		}
		searchFilter = target;
	}

	interface Props {
		open: boolean;
	}
	type SearchFilter = 'both' | 'surah' | 'verse';
	let { open }: Props = $props();

	let query = $state('');
	let inputEl: HTMLInputElement | undefined = $state();
	let searchIndex: SearchIndex | null = $state(null);
	let loading = $state(false);
	let loadError = $state<string | null>(null);
	let searchFilter = $state<SearchFilter>('both');

	let inFlightLoad: Promise<void> | null = null;

	async function ensureIndexLoaded() {
		if (searchIndex || inFlightLoad) return inFlightLoad;
		loading = true;
		loadError = null;
		inFlightLoad = (async () => {
			try {
				const res = await fetch(asset('data/quran.json'));
				if (!res.ok) {
					throw new Error(`تعذر تحميل نص القرآن (${toArabicNumeral(res.status)})`);
				}
				const data = (await res.json()) as { surahs: Surah[] };
				searchIndex = buildSearchIndex(data.surahs, (ayah) => quranIndexKeeper.pageForAyah(ayah));
			} catch (error) {
				loadError = error instanceof Error ? error.message : 'تعذر تحميل نص القرآن للبحث.';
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

	const matchingSurahs = $derived.by(() => {
		if (query.trim().length == 0) {
			return surahs;
		}
		return searchSurahs(surahs, query);
	});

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
		aria-label="البحث في السور والآيات"
		tabindex="-1"
		onkeydown={handleKeydown}
	>
		<div class="input-wrap">
			<button type="button" class="close-btn" onclick={close} aria-label="إغلاق البحث">
				<X size="22" />
			</button>
			<input
				bind:this={inputEl}
				class="search-input"
				type="search"
				placeholder="ابحث بجزء من الآية أو اسم السورة..."
				bind:value={query}
				aria-label="ابحث بجزء من الآية أو اسم السورة"
			/>
		</div>

		{@render quickFilters()}

		<div class="results">
			{#if searchFilter == 'both' || searchFilter == 'surah'}
				{@render matchedSurahs()}
			{/if}
			{#if loadError}
				<div class="status">
					<p class="error">{loadError}</p>
					<button type="button" class="btn" onclick={() => void ensureIndexLoaded()}>
						إعادة المحاولة
					</button>
				</div>
			{:else if !query.trim()}
				<p class="status muted">اكتب جزءاً من آية أو اسم السورة أو رقمها.</p>
			{:else if loading && matchingSurahs.length === 0}
				<p class="status muted">جارٍ تحميل نص القرآن...</p>
			{:else}
				{#if loading}
					<p class="status muted">جارٍ تحميل الآيات...</p>
				{:else if verseResults.matches.length > 0 && (searchFilter == 'both' || searchFilter == 'verse')}
					{@render matchedVerses()}
				{:else if matchingSurahs.length === 0}
					<p class="status muted" dir="rtl">لا توجد نتائج مطابقة لـ «{query.trim()}».</p>
				{/if}
			{/if}
		</div>
	</div>
{/if}

{#snippet quickFilters()}
	<div class="quick-filters">
		<button
			data-highlight={searchFilter == 'surah'}
			type="button"
			class="filter-btn"
			onclick={() => toggleSearchFilter('surah')}
			>السور ({toArabicNumeral(matchingSurahs.length)})</button
		>
		<button
			data-highlight={searchFilter == 'verse'}
			type="button"
			class="filter-btn"
			onclick={() => toggleSearchFilter('verse')}
			>الآيات ({toArabicNumeral(verseResults.total)})</button
		>
	</div>
{/snippet}

{#snippet matchedVerses()}
	<section class="group">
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
							<span class="verse-ref">
								<span class="arabic surah-label">{match.surahNameArabic}</span>
								<span class="arabic badge">آية {toArabicNumeral(match.ayahNumber)}</span>
							</span>
							<span class="surah-page">ص {toArabicNumeral(match.pageNumber)}</span>
						</div>
						<p class="arabic verse-text">{match.text}</p>
					</a>
				</li>
			{/each}
		</ol>
		{#if verseResults.total > verseResults.matches.length}
			<p class="status muted" dir="rtl">
				عرض أول {toArabicNumeral(verseResults.matches.length)} من أصل {toArabicNumeral(
					verseResults.total
				)} نتيجة — اكتب المزيد لتضييق البحث.
			</p>
		{/if}
	</section>
{/snippet}

{#snippet matchedSurahs()}
	{#if matchingSurahs.length > 0}
		<section class="group">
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
								<div class="surah-main">
									<span class="surah-num" aria-hidden="true">
										<span>{toArabicNumeral(surah.number)}</span>
									</span>
									<div class="surah-info">
										<span class="arabic surah-name">{surah.nameArabic}</span>
										<span class="surah-sub">
											الجزء {toArabicNumeral(surah.juzNumber)} · {formatAyahCount(surah.ayahCount)}
										</span>
									</div>
								</div>
								<span class="surah-page">ص {toArabicNumeral(surah.pageNumber)}</span>
							</div>
						</a>
					</li>
				{/each}
			</ol>
		</section>
	{/if}
{/snippet}

<style>
	.quick-filters {
		display: flex;
		direction: rtl;
		gap: 1px;
		border-bottom: 1px solid var(--border);
		background-color: var(--border);

		> button {
			flex-grow: 1;
		}
	}

	.filter-btn {
		border: none;
		padding: 0.6rem;
		background-color: var(--bg);
		color: var(--muted);
		font-size: 0.85rem;
		font-weight: 600;

		&[data-highlight='true'] {
			background-color: var(--accent-soft);
			color: var(--accent);
		}
	}

	.search-overlay {
		position: fixed;
		inset: 0;
		z-index: 20;
		display: grid;
		grid-template-rows: auto auto 1fr;
		background: var(--surface);
		color: var(--text);
	}

	.input-wrap {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.45rem 0.75rem;
		border-bottom: 1px solid var(--border);
		min-width: 0;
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
		padding: 0rem;
	}

	.results {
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
		font-size: 0.85rem;
	}

	.group-title {
		margin: 0;
		padding: 0.6rem 1rem;
		font-size: 0.85rem;
		font-weight: 600;
		direction: rtl;
		text-align: right;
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

	.surah-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		direction: rtl;
	}

	.surah-main {
		display: flex;
		align-items: center;
		gap: 0.85rem;
		min-width: 0;
	}

	.surah-num {
		display: grid;
		place-items: center;
		width: 1.9rem;
		height: 1.9rem;
		border: 1px solid var(--border);
		border-radius: 0.35rem;
		transform: rotate(45deg);
		color: var(--muted);
		font-size: 0.8rem;
		font-weight: 600;
		flex-shrink: 0;
		margin-inline-start: 0.25rem;
	}

	.surah-num > span {
		transform: rotate(-45deg);
		line-height: 1;
	}

	.surah-info {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		min-width: 0;
	}

	.surah-sub {
		color: var(--muted);
		font-size: 0.78rem;
		line-height: 1.3;
	}

	.surah-page {
		color: var(--muted);
		font-size: 0.82rem;
		white-space: nowrap;
		flex-shrink: 0;
		width: 6ch;
		text-align: right;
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

	.badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		color: var(--muted);
		font-weight: 600;
		font-size: 0.9rem;
		white-space: nowrap;
	}

	.surah-name {
		font-size: 1.35rem;
		line-height: 1.35;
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
