<script lang="ts">
	import type { Vec3 } from '$lib/math/linalg';
	import NumInput from './NumInput.svelte';

	let { v, name, color }: { v: Vec3; name: string; color: string } = $props();
	const axes = ['x', 'y', 'z'];
</script>

<div class="flex items-center gap-2">
	<span class="w-6 shrink-0 text-center font-mono text-base font-bold" style:color>{name}</span>
	<div class="grid flex-1 grid-cols-3 gap-1.5">
		{#each axes as a, i (a)}
			<NumInput value={v[i]} label={`${name} komponen ${a}`} onchange={(n) => (v[i] = n)} accent={color} />
		{/each}
	</div>
</div>
