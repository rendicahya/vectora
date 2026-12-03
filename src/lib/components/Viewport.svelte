<script lang="ts">
	import { onMount } from 'svelte';
	import { mode } from 'mode-watcher';
	import { Scene3D } from '$lib/three/scene';
	import { view } from '$lib/state.svelte';
	import IconBtn from './IconBtn.svelte';
	import Grid3x3 from '@lucide/svelte/icons/grid-3x3';
	import Tag from '@lucide/svelte/icons/tag';
	import Rotate3d from '@lucide/svelte/icons/rotate-3d';
	import Focus from '@lucide/svelte/icons/focus';

	let { scene = $bindable() }: { scene?: Scene3D } = $props();
	let host: HTMLDivElement;

	onMount(() => {
		const s = new Scene3D(host);
		scene = s;
		return () => {
			scene = undefined;
			s.dispose();
		};
	});

	$effect(() => scene?.setDark(mode.current === 'dark'));
	$effect(() => scene?.setGrid(view.grid));
	$effect(() => scene?.setLabels(view.labels));
	$effect(() => scene?.setAutoRotate(view.autoRotate));
</script>

<div class="relative h-full w-full overflow-hidden">
	<div bind:this={host} class="absolute inset-0"></div>

	<div class="bg-background/80 absolute top-3 right-3 flex gap-0.5 rounded-lg border p-0.5 shadow-sm backdrop-blur">
		<IconBtn label="Atur ulang kamera" onclick={() => scene?.resetCamera()}><Focus /></IconBtn>
		<IconBtn label="Grid bidang xy" active={view.grid} onclick={() => (view.grid = !view.grid)}><Grid3x3 /></IconBtn>
		<IconBtn label="Label" active={view.labels} onclick={() => (view.labels = !view.labels)}><Tag /></IconBtn>
		<IconBtn label="Putar otomatis" active={view.autoRotate} onclick={() => (view.autoRotate = !view.autoRotate)}>
			<Rotate3d />
		</IconBtn>
	</div>

	<p
		class="text-muted-foreground bg-background/70 pointer-events-none absolute bottom-3 left-3 hidden rounded-md px-2 py-1 text-xs backdrop-blur sm:block"
	>
		Seret: putar · Scroll: zoom · Klik kanan + seret: geser · Seret titik bulat: ubah vektor
	</p>
</div>
