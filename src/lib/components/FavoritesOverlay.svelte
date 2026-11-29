<script lang="ts">
	import SavedVersesOverlay from '#lib/components/SavedVersesOverlay.svelte';
	import { favorites } from '#lib/stores/favorites.svelte.ts';

	interface Props {
		open: boolean;
	}

	let { open }: Props = $props();
</script>

<SavedVersesOverlay
	{open}
	title="المفضلة"
	emptyMessage="لا توجد آيات مفضلة بعد."
	removeLabel="إزالة من المفضلة"
	items={favorites.items}
	loaded={favorites.loaded}
	onRemove={(ayah) => favorites.remove(ayah)}
/>
