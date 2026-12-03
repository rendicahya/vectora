<script lang="ts" module>
	import type { Mat3 } from '$lib/math/linalg';

	const c45 = Math.SQRT1_2;
	export const PRESETS: { name: string; A: Mat3 }[] = [
		{ name: 'Identitas', A: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] },
		{ name: 'Rotasi z 45°', A: [[c45, -c45, 0], [c45, c45, 0], [0, 0, 1]] },
		{ name: 'Rotasi x 90°', A: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] },
		{ name: 'Skala', A: [[2, 0, 0], [0, 1, 0], [0, 0, 0.5]] },
		{ name: 'Geser (shear)', A: [[1, 1, 0], [0, 1, 0], [0, 0, 1]] },
		{ name: 'Refleksi xy', A: [[1, 0, 0], [0, 1, 0], [0, 0, -1]] },
		{ name: 'Proyeksi xy', A: [[1, 0, 0], [0, 1, 0], [0, 0, 0]] },
		{ name: 'Simetris', A: [[2, 1, 0], [1, 2, 0], [0, 0, 1.5]] },
		{ name: 'Singular', A: [[1, 2, 1], [0, 1, 1], [1, 3, 2]] },
		{ name: 'Umum', A: [[1, 0.5, 0], [0.5, 1.5, 0.5], [0, 1, 1]] }
	];
</script>

<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import Shuffle from '@lucide/svelte/icons/shuffle';

	let { onpick }: { onpick: (A: Mat3) => void } = $props();

	function random(): Mat3 {
		const r = () => Math.round((Math.random() * 4 - 2) * 2) / 2;
		return [0, 1, 2].map(() => [r(), r(), r()]) as Mat3;
	}
</script>

<div class="flex flex-wrap gap-1.5">
	{#each PRESETS as p (p.name)}
		<Button variant="outline" size="xs" onclick={() => onpick(p.A.map((r) => [...r]) as Mat3)}>{p.name}</Button>
	{/each}
	<Button variant="outline" size="xs" onclick={() => onpick(random())}><Shuffle />Acak</Button>
</div>
