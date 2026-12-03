<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { Slider } from '$lib/components/ui/slider';
	import Play from '@lucide/svelte/icons/play';
	import Pause from '@lucide/svelte/icons/pause';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import { matrix, pauseTransform, playTransform } from '$lib/state.svelte';
	import { fmt } from '$lib/math/format';
</script>

<div class="bg-muted/40 space-y-2.5 rounded-lg border p-3">
	<div class="flex items-center gap-2">
		<Button
			size="sm"
			onclick={() => (matrix.playing ? pauseTransform() : playTransform())}
			aria-label={matrix.playing ? 'Jeda animasi' : 'Putar animasi'}
		>
			{#if matrix.playing}<Pause />Jeda{:else}<Play />Animasikan{/if}
		</Button>
		<Button
			size="icon-sm"
			variant="outline"
			aria-label="Kembali ke identitas (t = 0)"
			onclick={() => {
				pauseTransform();
				matrix.t = 0;
			}}><RotateCcw /></Button
		>
		<span class="text-muted-foreground ml-auto font-mono text-xs tabular-nums">t = {fmt(matrix.t)}</span>
	</div>
	<Slider
		type="single"
		value={matrix.t}
		onValueChange={(v: number) => {
			pauseTransform();
			matrix.t = v;
		}}
		min={0}
		max={1}
		step={0.01}
		aria-label="Parameter transformasi t"
	/>
	<p class="text-muted-foreground text-xs leading-relaxed">
		Menampilkan <span class="font-mono">M(t) = (1 − t)I + tA</span>: dari identitas (t = 0) ke matriks A (t = 1).
	</p>
</div>
