<script lang="ts">
	import { cn } from '$lib/utils';

	let {
		value,
		onchange,
		label,
		accent,
		accentSide = 'bottom',
		class: className = ''
	}: {
		value: number;
		onchange: (v: number) => void;
		label?: string;
		accent?: string;
		accentSide?: 'bottom' | 'left';
		class?: string;
	} = $props();

	// Keep the text the user is typing (e.g. "-", "1.") while it is not yet a number.
	let text = $state('');
	let focused = $state(false);
	const shown = $derived(focused ? text : String(Math.round(value * 1000) / 1000));
</script>

<input
	type="text"
	inputmode="decimal"
	aria-label={label}
	class={cn(
		'border-input bg-background dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full min-w-0 rounded-md border px-1.5 text-center font-mono text-sm tabular-nums outline-none focus-visible:ring-3',
		accent && (accentSide === 'bottom' ? 'border-b-2' : 'border-l-2'),
		className
	)}
	style:border-bottom-color={accent && accentSide === 'bottom' ? accent : undefined}
	style:border-left-color={accent && accentSide === 'left' ? accent : undefined}
	value={shown}
	onfocus={(e) => {
		text = String(Math.round(value * 1000) / 1000);
		focused = true;
		e.currentTarget.select();
	}}
	onblur={() => (focused = false)}
	oninput={(e) => {
		text = e.currentTarget.value;
		const n = parseFloat(text.replace(',', '.').replace('−', '-'));
		if (Number.isFinite(n)) onchange(n);
	}}
	onkeydown={(e) => {
		if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
			e.preventDefault();
			const step = e.shiftKey ? 1 : 0.1;
			const n = Math.round((value + (e.key === 'ArrowUp' ? step : -step)) * 1000) / 1000;
			text = String(n);
			onchange(n);
		}
	}}
/>
