<script lang="ts">
	import {
		cloneMat,
		col,
		det,
		inverse,
		lerpMat,
		matVec,
		rank,
		trace,
		type Mat3,
		type Vec3
	} from '$lib/math/linalg';
	import { fmt, fmtVec, snap } from '$lib/math/format';
	import { C, type Scene3D } from '$lib/three/scene';
	import { matrix } from '$lib/state.svelte';
	import Section from '../Section.svelte';
	import MatrixInput from '../MatrixInput.svelte';
	import MatrixPresets from '../MatrixPresets.svelte';
	import TimeControl from '../TimeControl.svelte';
	import ToggleRow from '../ToggleRow.svelte';
	import Stats from '../Stats.svelte';
	import VectorInput from '../VectorInput.svelte';

	let { scene }: { scene: Scene3D } = $props();

	const A = $derived(cloneMat(matrix.A));
	const M = $derived(lerpMat(A, matrix.t));

	const snap3 = (p: Vec3): Vec3 => [snap(p[0]), snap(p[1]), snap(p[2])];

	/** Images of the integer lattice lines under M. */
	function latticeLines(M: Mat3, n: number, planeOnly: boolean): Vec3[] {
		const out: Vec3[] = [];
		const range = Array.from({ length: 2 * n + 1 }, (_, i) => i - n);
		for (const a of range)
			for (const c of planeOnly ? [0] : range) {
				// lines parallel to x, y (and z for 3D lattice)
				out.push(matVec(M, [-n, a, c]), matVec(M, [n, a, c]));
				out.push(matVec(M, [a, -n, c]), matVec(M, [a, n, c]));
				if (!planeOnly) out.push(matVec(M, [a, c, -n]), matVec(M, [a, c, n]));
			}
		return out;
	}

	$effect(() => {
		const m = M;
		const t = matrix.t;
		const o = {
			lattice: matrix.lattice,
			cube: matrix.cube,
			basis: matrix.basis,
			probe: matrix.probe,
			x: [...matrix.x] as Vec3
		};
		scene.setContent((b) => {
			const latticeColor = b.dark ? '#a78bfa' : '#7c3aed';
			if (o.lattice) {
				b.segments(latticeLines(m, 2, false), latticeColor, b.dark ? 0.16 : 0.2);
				b.segments(latticeLines(m, 4, true), latticeColor, 0.55);
			}
			if (o.cube) b.parallelepiped(col(m, 0), col(m, 1), col(m, 2), C.sum, 0.16);
			if (o.basis) {
				const names = t === 1 ? ['Aî', 'Aĵ', 'Ak̂'] : ['î', 'ĵ', 'k̂'];
				const colors = [C.x, C.y, C.z];
				for (let j = 0; j < 3; j++) {
					const cj = col(m, j);
					b.arrow(cj, colors[j], { label: names[j], radius: 0.045 });
					if (t === 1)
						b.handle(`e${j}`, cj, colors[j], (p) => {
							const q = snap3(p);
							for (let i = 0; i < 3; i++) matrix.A[i][j] = q[i];
						});
				}
			}
			if (o.probe) {
				b.arrow(o.x, b.dark ? '#a1a1aa' : '#71717a', { label: 'x', radius: 0.03, opacity: 0.8 });
				b.arrow(matVec(m, o.x), C.u, { label: t === 1 ? 'Ax' : 'M(t)x' });
				b.handle('x', o.x, '#a1a1aa', (p) => (matrix.x = snap3(p)));
			}
		});
	});

	const d = $derived(det(A));
	const r = $derived(rank(A));
</script>

<Section title="Matriks A">
	<MatrixInput A={matrix.A} />
	<MatrixPresets onpick={(P) => (matrix.A = P)} />
	<p class="text-muted-foreground text-xs leading-relaxed">
		Kolom-kolom A adalah ke mana vektor basis <span class="font-mono" style:color={C.x}>î</span>,
		<span class="font-mono" style:color={C.y}>ĵ</span>, <span class="font-mono" style:color={C.z}>k̂</span> dipetakan.
		Saat t = 1, seret ujung vektor basis untuk mengubah kolom A.
	</p>
</Section>

<TimeControl />

<Section title="Tampilkan">
	<div class="space-y-1">
		<ToggleRow bind:checked={matrix.basis} label="Vektor basis" hint="Aî, Aĵ, Ak̂" color={C.x} />
		<ToggleRow bind:checked={matrix.lattice} label="Kisi (grid) hasil transformasi" color="#8b5cf6" />
		<ToggleRow bind:checked={matrix.cube} label="Kubus satuan → paralelepipedum" color={C.sum} />
		<ToggleRow bind:checked={matrix.probe} label="Vektor uji x dan Ax" color={C.u} />
	</div>
	{#if matrix.probe}
		<VectorInput v={matrix.x} name="x" color="#a1a1aa" />
		<p class="text-muted-foreground font-mono text-xs">Ax = {fmtVec(matVec(A, [...matrix.x] as Vec3))}</p>
	{/if}
</Section>

<Section title="Sifat">
	<Stats
		items={[
			{ label: 'det(A)', value: fmt(d, 3), strong: true },
			{ label: 'trace(A)', value: fmt(trace(A), 3) },
			{ label: 'rank(A)', value: String(r) },
			{ label: 'invertibel?', value: inverse(A) ? 'ya' : 'tidak (singular)' },
			{ label: 'det(M(t))', value: fmt(det(M), 3) }
		]}
	/>
	<p class="text-muted-foreground text-xs leading-relaxed">
		{#if r === 3}
			Rank 3: ruang 3D dipetakan ke seluruh ruang 3D — transformasi dapat dibalik.
		{:else if r === 2}
			Rank 2: seluruh ruang dipipihkan ke sebuah <b>bidang</b>; informasi satu dimensi hilang (det = 0).
		{:else if r === 1}
			Rank 1: seluruh ruang dipipihkan ke sebuah <b>garis</b> (det = 0).
		{:else}
			Rank 0: semua vektor dipetakan ke titik asal.
		{/if}
	</p>
</Section>
