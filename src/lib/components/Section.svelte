<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, aside, children }: { title: string; aside?: Snippet; children: Snippet } = $props();
</script>

<section class="space-y-2.5">
	<div class="flex items-center justify-between gap-2">
		<h3 class="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">{title}</h3>
		{#if aside}{@render aside()}{/if}
	</div>
	{@render children()}
</section>
