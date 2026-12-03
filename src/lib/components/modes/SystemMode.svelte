<script lang="ts">
	import {
		clipLineToBox,
		cloneMat,
		dot,
		planeBoxPolygon,
		planePlaneLine,
		solveSystem,
		type Mat3,
		type Vec3
	} from '$lib/math/linalg';
	import { fmt, fmtVec } from '$lib/math/format';
	import { C, type Scene3D } from '$lib/three/scene';
	import { system } from '$lib/state.svelte';
	import { Button } from '$lib/components/ui/button';
	import Section from '../Section.svelte';
	import NumInput from '../NumInput.svelte';
	import ToggleRow from '../ToggleRow.svelte';
	import Stats from '../Stats.svelte';

	let { scene }: { scene: Scene3D } = $props();

	const BOX = 4;
	const PRESETS: { name: string; A: Mat3; b: Vec3 }[] = [
		{ name: 'Solusi tunggal', A: [[1, 1, 1], [0, 2, 5], [2, 5, -1]], b: [6, -4, 27] },
		{ name: 'Tak hingga (garis)', A: [[1, 1, 1], [1, -1, 0], [2, 0, 1]], b: [3, 0, 3] },
		{ name: 'Tak hingga (bidang)', A: [[1, 1, 1], [2, 2, 2], [-1, -1, -1]], b: [1, 2, -1] },
		{ name: 'Tak ada (prisma)', A: [[1, 0, 1], [0, 1, 1], [1, 1, 2]], b: [1, 1, 3] },
		{ name: 'Tak ada (sejajar)', A: [[0, 0, 1], [0, 0, 1], [1, 0, 0]], b: [1, -1, 0] }
	];

	const A = $derived(cloneMat(system.A));
	const bv = $derived([...system.b] as Vec3);
	const res = $derived(solveSystem(A, bv));

	$effect(() => {
		const a = A;
		const rhs = bv;
		const r = res;
		const show = [...system.show];
		const o = { solution: system.solution, pairLines: system.pairLines };
		scene.setContent((b) => {
			a.forEach((n, i) => {
				if (!show[i]) return;
				b.polygon(planeBoxPolygon(n, rhs[i], BOX), C.plane[i], 0.2);
			});
			if (o.pairLines) {
				for (let i = 0; i < 3; i++)
					for (let j = i + 1; j < 3; j++) {
						const l = planePlaneLine(a[i], rhs[i], a[j], rhs[j]);
						const seg = l && clipLineToBox(l.point, l.dir, BOX);
						if (seg) b.line(seg[0], seg[1], b.dark ? '#e4e4e7' : '#3f3f46', { dashed: true, opacity: 0.8 });
					}
			}
			if (o.solution) {
				const s = r.solution;
				if (s.kind === 'unique') b.point(s.point, C.solution, 0.12, fmtVec(s.point));
				else if (s.kind === 'line') {
					const seg = clipLineToBox(s.point, s.dir, BOX);
					if (seg) b.rod(seg[0], seg[1], C.solution, 0.045);
				} else if (s.kind === 'plane') {
					b.polygon(planeBoxPolygon(s.normal, dot(s.normal, s.point), BOX), C.solution, 0.12);
				}
			}
		});
	});

	const vars = ['x', 'y', 'z'];
	const kindText = $derived.by(() => {
		const s = res.solution;
		switch (s.kind) {
			case 'unique':
				return { title: 'Solusi tunggal', desc: 'Ketiga bidang berpotongan di satu titik.', ok: true };
			case 'line':
				return { title: 'Tak hingga banyak solusi', desc: 'Bidang-bidang berpotongan pada satu garis.', ok: true };
			case 'plane':
				return { title: 'Tak hingga banyak solusi', desc: 'Semua bidang berimpit menjadi satu bidang.', ok: true };
			case 'all':
				return { title: 'Semua (x, y, z) adalah solusi', desc: 'Semua persamaan berbentuk 0 = 0.', ok: true };
			default:
				return {
					title: 'Tidak ada solusi',
					desc: 'Sistem tidak konsisten: tidak ada titik yang terletak di ketiga bidang sekaligus.',
					ok: false
				};
		}
	});
</script>

<Section title="Sistem persamaan Ax = b">
	<div class="grid grid-cols-[repeat(3,1fr)_auto_1fr] items-center gap-1.5">
		{#each vars as v (v)}
			<div class="text-muted-foreground text-center font-mono text-xs">{v}</div>
		{/each}
		<div></div>
		<div class="text-muted-foreground text-center font-mono text-xs">b</div>
		{#each [0, 1, 2] as i (i)}
			{#each [0, 1, 2] as j (j)}
				<NumInput
					value={system.A[i][j]}
					label={`koefisien ${vars[j]} persamaan ${i + 1}`}
					onchange={(n) => (system.A[i][j] = n)}
					accent={j === 0 ? C.plane[i] : undefined}
					accentSide="left"
				/>
			{/each}
			<span class="text-muted-foreground px-0.5 font-mono">=</span>
			<NumInput value={system.b[i]} label={`ruas kanan persamaan ${i + 1}`} onchange={(n) => (system.b[i] = n)} />
		{/each}
	</div>
	<div class="text-muted-foreground space-y-0.5 font-mono text-xs">
		{#each [0, 1, 2] as i (i)}
			<div style:color={C.plane[i]}>
				{fmt(A[i][0])}x {A[i][1] < 0 ? '−' : '+'} {fmt(Math.abs(A[i][1]))}y {A[i][2] < 0 ? '−' : '+'}
				{fmt(Math.abs(A[i][2]))}z = {fmt(bv[i])}
			</div>
		{/each}
	</div>
	<div class="flex flex-wrap gap-1.5">
		{#each PRESETS as p (p.name)}
			<Button
				variant="outline"
				size="xs"
				onclick={() => {
					system.A = p.A.map((r) => [...r]) as Mat3;
					system.b = [...p.b] as Vec3;
				}}>{p.name}</Button
			>
		{/each}
	</div>
</Section>

<Section title="Tampilkan">
	<div class="space-y-1">
		{#each [0, 1, 2] as i (i)}
			<ToggleRow bind:checked={system.show[i]} label={`Bidang persamaan ${i + 1}`} color={C.plane[i]} />
		{/each}
		<ToggleRow bind:checked={system.solution} label="Himpunan solusi" color={C.solution} />
		<ToggleRow bind:checked={system.pairLines} label="Garis potong antar dua bidang" />
	</div>
</Section>

<Section title="Solusi">
	<div
		class="rounded-lg border p-3 {kindText.ok
			? 'border-emerald-500/50 bg-emerald-500/5'
			: 'border-red-500/50 bg-red-500/5'}"
	>
		<div class="font-semibold {kindText.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}">
			{kindText.title}
		</div>
		<p class="text-muted-foreground mt-0.5 text-xs">{kindText.desc}</p>
		<div class="mt-2 font-mono text-sm">
			{#if res.solution.kind === 'unique'}
				(x, y, z) = {fmtVec(res.solution.point, 3)}
			{:else if res.solution.kind === 'line'}
				x = {fmtVec(res.solution.point, 3)} + s·{fmtVec(res.solution.dir, 3)}
			{:else if res.solution.kind === 'plane'}
				{@const n = res.solution.normal}
				{fmt(n[0], 3)}x + {fmt(n[1], 3)}y + {fmt(n[2], 3)}z = {fmt(dot(n, res.solution.point), 3)}
			{/if}
		</div>
	</div>
	<Stats
		items={[
			{ label: 'rank(A)', value: String(res.rankA) },
			{ label: 'rank([A | b])', value: String(res.rankAug) },
			{ label: 'variabel bebas', value: res.solution.kind === 'none' ? '—' : String(3 - res.rankA) }
		]}
	/>
	<p class="text-muted-foreground text-xs leading-relaxed">
		Teorema Rouché–Capelli: sistem konsisten jika rank(A) = rank([A | b]); solusinya tunggal jika rank tersebut sama dengan
		banyaknya variabel (3).
	</p>
</Section>
