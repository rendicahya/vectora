<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Tooltip from '$lib/components/ui/tooltip';

	let {
		label,
		onclick,
		active = false,
		variant = 'ghost',
		side = 'bottom',
		children
	}: {
		label: string;
		onclick: () => void;
		active?: boolean;
		variant?: 'ghost' | 'outline' | 'secondary';
		side?: 'top' | 'bottom' | 'left' | 'right';
		children: Snippet;
	} = $props();
</script>

<Tooltip.Root>
	<Tooltip.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				{variant}
				size="icon"
				aria-label={label}
				aria-pressed={active}
				class={active ? 'bg-muted text-foreground' : ''}
				{onclick}
			>
				{@render children()}
			</Button>
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Content {side}>{label}</Tooltip.Content>
</Tooltip.Root>
