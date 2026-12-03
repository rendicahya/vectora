<script lang="ts">
	export interface StatItem {
		label: string;
		value: string;
		color?: string;
		strong?: boolean;
	}
	let { items }: { items: StatItem[] } = $props();
</script>

<dl class="bg-muted/50 divide-border/60 divide-y rounded-lg border text-sm">
	{#each items as it (it.label)}
		<div class="flex items-baseline justify-between gap-3 px-3 py-1.5">
			<dt class="text-muted-foreground flex items-center gap-1.5">
				{#if it.color}<span class="size-2 rounded-full" style:background={it.color}></span>{/if}
				{it.label}
			</dt>
			<dd class="text-right font-mono tabular-nums {it.strong ? 'font-semibold' : ''}">{it.value}</dd>
		</div>
	{/each}
</dl>
