<script lang="ts">
	import { Switch } from '$lib/components/ui/switch';

	let {
		checked = $bindable(),
		label,
		color,
		hint
	}: { checked: boolean; label: string; color?: string; hint?: string } = $props();
	const id = `t-${Math.random().toString(36).slice(2, 9)}`;
</script>

<div class="flex items-center justify-between gap-3 py-0.5">
	<label for={id} class="flex min-w-0 cursor-pointer items-center gap-2 text-sm">
		{#if color}<span class="size-2.5 shrink-0 rounded-full" style:background={color}></span>{/if}
		<span class="truncate">{label}</span>
		{#if hint}<span class="text-muted-foreground font-mono text-xs">{hint}</span>{/if}
	</label>
	<Switch {id} bind:checked size="sm" />
</div>
