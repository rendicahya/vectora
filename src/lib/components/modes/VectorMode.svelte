<script lang="ts">
	import { add, angle, cross, dot, norm, project, sub, type Vec3 } from '$lib/math/linalg';
	import { deg, fmt, fmtVec, snap } from '$lib/math/format';
	import { C, type Scene3D } from '$lib/three/scene';
	import { vectors } from '$lib/state.svelte';
	import Section from '../Section.svelte';
	import VectorInput from '../VectorInput.svelte';
	import ToggleRow from '../ToggleRow.svelte';
	import Stats from '../Stats.svelte';

	let { scene }: { scene: Scene3D } = $props();

	const snap3 = (p: Vec3): Vec3 => [snap(p[0]), snap(p[1]), snap(p[2])];

	const s = $derived.by(() => {
		const u = [...vectors.u] as Vec3;
		const v = [...vectors.v] as Vec3;
		const th = angle(u, v);
		const c = cross(u, v);
		return { u, v, dot: dot(u, v), th, c, area: norm(c), proj: project(u, v) };
	});

	$effect(() => {
		const { u, v, c, proj } = s;
		const o = { ...vectors };
		scene.setContent((b) => {
			if (o.area) b.parallelogram(u, v, C.sum, 0.14);
			if (o.sum) {
				const w = add(u, v);
				b.line(u, w, C.v, { dashed: true, opacity: 0.7 });
				b.line(v, w, C.u, { dashed: true, opacity: 0.7 });
				b.arrow(w, C.sum, { label: 'u + v' });
			}
			if (o.diff) b.arrow(u, C.diff, { from: v, label: 'u − v', radius: 0.03 });
			if (o.cross) b.arrow(c, C.cross, { label: 'u × v' });
			if (o.proj) {
				b.line(u, proj, C.proj, { dashed: true });
				b.arrow(proj, C.proj, { label: 'proyᵥu', radius: 0.045 });
			}
			b.arrow(u, C.u, { label: 'u' });
			b.arrow(v, C.v, { label: 'v' });
			b.handle('u', u, C.u, (p) => (vectors.u = snap3(p)));
			b.handle('v', v, C.v, (p) => (vectors.v = snap3(p)));
		});
	});
</script>

<Section title="Vektor">
	<VectorInput v={vectors.u} name="u" color={C.u} />
	<VectorInput v={vectors.v} name="v" color={C.v} />
	<p class="text-muted-foreground text-xs">Tip: seret ujung bulat vektor di tampilan 3D untuk mengubahnya.</p>
</Section>

<Section title="Tampilkan">
	<div class="space-y-1">
		<ToggleRow bind:checked={vectors.sum} label="Penjumlahan" hint="u + v" color={C.sum} />
		<ToggleRow bind:checked={vectors.diff} label="Selisih" hint="u − v" color={C.diff} />
		<ToggleRow bind:checked={vectors.cross} label="Hasil kali silang" hint="u × v" color={C.cross} />
		<ToggleRow bind:checked={vectors.proj} label="Proyeksi u pada v" hint="proyᵥu" color={C.proj} />
		<ToggleRow bind:checked={vectors.area} label="Jajaran genjang u, v" color={C.sum} />
	</div>
</Section>

<Section title="Hasil">
	<Stats
		items={[
			{ label: '‖u‖', value: fmt(norm(s.u), 3), color: C.u },
			{ label: '‖v‖', value: fmt(norm(s.v), 3), color: C.v },
			{ label: 'u + v', value: fmtVec(add(s.u, s.v)), color: C.sum },
			{ label: 'u − v', value: fmtVec(sub(s.u, s.v)), color: C.diff },
			{ label: 'u · v', value: fmt(s.dot, 3), strong: true },
			{ label: 'sudut θ', value: s.th === null ? '—' : `${fmt(deg(s.th), 1)}°` },
			{ label: 'u × v', value: fmtVec(s.c), color: C.cross },
			{ label: 'luas = ‖u × v‖', value: fmt(s.area, 3) },
			{ label: 'proyᵥu', value: fmtVec(s.proj), color: C.proj }
		]}
	/>
	<div class="text-muted-foreground space-y-1.5 text-xs leading-relaxed">
		<p>
			<span class="text-foreground font-mono">u · v = ‖u‖‖v‖ cos θ</span>
			{#if s.th !== null && Math.abs(s.dot) < 1e-9}
				— <span class="font-medium text-emerald-600 dark:text-emerald-400">u dan v tegak lurus (ortogonal).</span>
			{:else if s.th !== null && s.area < 1e-9}
				— <span class="font-medium text-amber-600 dark:text-amber-400">u dan v sejajar (bergantung linear).</span>
			{/if}
		</p>
		<p>
			<span class="text-foreground font-mono">u × v</span> tegak lurus terhadap u dan v; panjangnya sama dengan luas jajaran
			genjang yang dibentuk u dan v (kaidah tangan kanan).
		</p>
	</div>
</Section>
