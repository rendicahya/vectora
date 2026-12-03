<script lang="ts">
	import type { Mat3 } from '$lib/math/linalg';
	import { C } from '$lib/three/scene';
	import NumInput from './NumInput.svelte';

	/** Columns are coloured as the images of î, ĵ, k̂ when `basisCols` is set. */
	let { A, basisCols = true, rowColors }: { A: Mat3; basisCols?: boolean; rowColors?: readonly string[] } =
		$props();
	const colColors = [C.x, C.y, C.z];
	const colNames = ['Aî', 'Aĵ', 'Ak̂'];
</script>

<div class="flex items-stretch gap-1.5">
	<div class="border-foreground/50 w-1.5 rounded-l-sm border-y-2 border-l-2"></div>
	<div class="grid flex-1 grid-cols-3 gap-1.5 py-1">
		{#if basisCols}
			{#each colNames as n, j (j)}
				<div class="text-center font-mono text-[11px] font-semibold" style:color={colColors[j]}>{n}</div>
			{/each}
		{/if}
		{#each [0, 1, 2] as i (i)}
			{#each [0, 1, 2] as j (j)}
				<NumInput
					value={A[i][j]}
					label={`baris ${i + 1}, kolom ${j + 1}`}
					onchange={(n) => (A[i][j] = n)}
					accent={basisCols ? colColors[j] : rowColors?.[i]}
					accentSide={basisCols ? 'bottom' : 'left'}
				/>
			{/each}
		{/each}
	</div>
	<div class="border-foreground/50 w-1.5 rounded-r-sm border-y-2 border-r-2"></div>
</div>
