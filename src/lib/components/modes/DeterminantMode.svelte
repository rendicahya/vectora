<script lang="ts">
	import { cloneMat, col, cofactorTerms, det, lerpMat, scale, add, type Vec3 } from '$lib/math/linalg';
	import { fmt } from '$lib/math/format';
	import { C, type Scene3D } from '$lib/three/scene';
	import { matrix } from '$lib/state.svelte';
	import Section from '../Section.svelte';
	import MatrixInput from '../MatrixInput.svelte';
	import MatrixPresets from '../MatrixPresets.svelte';
	import TimeControl from '../TimeControl.svelte';
	import ToggleRow from '../ToggleRow.svelte';
	import Stats from '../Stats.svelte';

	let { scene }: { scene: Scene3D } = $props();

	const POS = '#3b82f6';
	const NEG = '#ef4444';
	const ZERO = '#a1a1aa';

	const A = $derived(cloneMat(matrix.A));
	const M = $derived(lerpMat(A, matrix.t));
	const dA = $derived(det(A));
	const dM = $derived(det(M));
	const terms = $derived(cofactorTerms(A));
	const tol = 1e-9;
	const colorOf = (d: number) => (Math.abs(d) < tol ? ZERO : d > 0 ? POS : NEG);

	$effect(() => {
		const m = M;
		const d = dM;
		const ghost = matrix.ghostCube;
		scene.setContent((b) => {
			if (ghost)
				b.parallelepiped([1, 0, 0], [0, 1, 0], [0, 0, 1], b.dark ? '#a1a1aa' : '#71717a', 0.06);
			const c: Vec3[] = [col(m, 0), col(m, 1), col(m, 2)];
			const color = colorOf(d);
			b.parallelepiped(c[0], c[1], c[2], color, 0.28);
			[C.x, C.y, C.z].forEach((k, j) => b.arrow(c[j], k, { label: ['a₁', 'a₂', 'a₃'][j], radius: 0.04 }));
			const centre = scale(add(add(c[0], c[1]), c[2]), 0.5);
			b.label(centre, `V = ${fmt(Math.abs(d), 2)}`, color);
		});
	});
</script>

<Section title="Matriks A">
	<MatrixInput A={matrix.A} />
	<MatrixPresets onpick={(P) => (matrix.A = P)} />
</Section>

<TimeControl />

<Section title="Determinan sebagai volume">
	<div
		class="rounded-lg border p-3 text-center"
		style:border-color={colorOf(dM)}
		style:background={`color-mix(in oklch, ${colorOf(dM)} 10%, transparent)`}
	>
		<div class="text-muted-foreground text-xs">det(M(t))</div>
		<div class="font-mono text-3xl font-semibold tabular-nums" style:color={colorOf(dM)}>{fmt(dM, 3)}</div>
		<div class="mt-1 text-xs">
			{#if Math.abs(dM) < tol}
				Ruang <b>runtuh</b> menjadi bidang/garis — volume 0, matriks singular.
			{:else if dM > 0}
				Orientasi <b>dipertahankan</b> (tangan kanan tetap tangan kanan).
			{:else}
				Orientasi <b>dibalik</b> (seperti dicerminkan).
			{/if}
		</div>
	</div>
	<ToggleRow bind:checked={matrix.ghostCube} label="Kubus satuan (volume 1) sebagai pembanding" />
	<p class="text-muted-foreground text-xs leading-relaxed">
		Kubus satuan dipetakan menjadi paralelepipedum yang dibentuk kolom <span class="font-mono">a₁, a₂, a₃</span>.
		Volumenya = |det A|. Setiap volume di ruang dikalikan dengan faktor yang sama.
	</p>
</Section>

<Section title="Ekspansi kofaktor (baris 1)">
	{@const [[a, b, c], [dd, e, f], [g, h, i]] = A}
	<div class="bg-muted/50 space-y-1 overflow-x-auto rounded-lg border p-3 font-mono text-xs leading-relaxed whitespace-nowrap">
		<div>det A = a(ei − fh) − b(di − fg) + c(dh − eg)</div>
		<div class="text-muted-foreground">
			= {fmt(a)}·({fmt(e)}·{fmt(i)} − {fmt(f)}·{fmt(h)}) − {fmt(b)}·({fmt(dd)}·{fmt(i)} − {fmt(f)}·{fmt(g)}) + {fmt(c)}·({fmt(dd)}·{fmt(h)} − {fmt(e)}·{fmt(g)})
		</div>
		<div>= {fmt(terms[0], 3)} + ({fmt(terms[1], 3)}) + ({fmt(terms[2], 3)})</div>
		<div class="font-semibold">= {fmt(dA, 3)}</div>
	</div>
	<p class="text-muted-foreground text-xs">
		Ekuivalen dengan hasil kali tripel: <span class="font-mono">det A = a₁ · (a₂ × a₃)</span>.
	</p>
</Section>

<Section title="Ringkasan">
	<Stats
		items={[
			{ label: 'det(A)', value: fmt(dA, 3), strong: true, color: colorOf(dA) },
			{ label: 'volume |det A|', value: fmt(Math.abs(dA), 3) },
			{ label: 'det(A⁻¹)', value: Math.abs(dA) < tol ? 'tidak ada' : fmt(1 / dA, 3) },
			{ label: 'det(Aᵀ)', value: fmt(dA, 3) }
		]}
	/>
</Section>
