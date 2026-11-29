<script lang="ts">
	import SavedVersesOverlay from '#lib/components/SavedVersesOverlay.svelte';
	import { bookmarks } from '#lib/stores/bookmarks.svelte.ts';

	interface Props {
		open: boolean;
	}

	let { open }: Props = $props();
</script>

<SavedVersesOverlay
	{open}
	title="العلامات المرجعية"
	emptyMessage="لا توجد علامات مرجعية بعد."
	removeLabel="حذف العلامة المرجعية"
	items={bookmarks.items}
	loaded={bookmarks.loaded}
	onRemove={(ayah) => bookmarks.remove(ayah)}
/>
