<script lang="ts">
	import * as THREE from 'three';
	import {
		angle,
		clipLineToBox,
		cloneMat,
		cross,
		dot,
		eigen,
		lerpMat,
		matVec,
		scale,
		type Vec3
	} from '$lib/math/linalg';
	import { deg, fmt, fmtComplex, fmtVec, snap } from '$lib/math/format';
	import { C, EXTENT, type Scene3D } from '$lib/three/scene';
	import { matrix } from '$lib/state.svelte';
	import { Badge } from '$lib/components/ui/badge';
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
	const E = $derived(eigen(A));
	const ROT = '#8b5cf6';

	/** Evenly spread unit directions (Fibonacci sphere). */
	const DIRS: Vec3[] = (() => {
		const n = 90;
		const out: Vec3[] = [];
		const g = Math.PI * (3 - Math.sqrt(5));
		for (let i = 0; i < n; i++) {
			const z = 1 - (2 * (i + 0.5)) / n;
			const r = Math.sqrt(1 - z * z);
			out.push([Math.cos(g * i) * r, Math.sin(g * i) * r, z]);
		}
		return out;
	})();

	const snap3 = (p: Vec3): Vec3 => [snap(p[0]), snap(p[1]), snap(p[2])];

	/** Angle between v and Mv, folded to [0°, 90°] (0 = same line). */
	function lineAngle(v: Vec3, w: Vec3): number | null {
		const a = angle(v, w);
		return a === null ? null : Math.min(a, Math.PI - a);
	}

	$effect(() => {
		const m = M;
		const t = matrix.t;
		const e = E;
		const o = {
			samples: matrix.samples,
			lines: matrix.eigenLines,
			probe: matrix.probeEig,
			pv: [...matrix.pv] as Vec3
		};
		scene.setContent((b) => {
			const L = EXTENT;
			// eigenspaces
			if (o.lines) {
				e.real.forEach((ev, k) => {
					const color = C.eig[k % 3];
					if (ev.vectors.length === 2) b.disc(cross(ev.vectors[0], ev.vectors[1]), 3.2, color, 0.12);
					if (ev.vectors.length <= 2)
						for (const v of ev.vectors) {
							const seg = clipLineToBox([0, 0, 0], v, L);
							if (seg) b.line(seg[0], seg[1], color, { opacity: 0.7 });
						}
				});
				if (e.invariantPlaneNormal) b.disc(e.invariantPlaneNormal, 3.2, ROT, 0.1);
			}
			// sample directions: v ↦ M v, coloured by how close Mv stays to v's line
			if (o.samples) {
				const pts: Vec3[] = [];
				const cols: THREE.Color[] = [];
				const base = new THREE.Color(b.dark ? '#52525b' : '#a1a1aa');
				const hot = new THREE.Color(C.eig[0]);
				for (const d of DIRS) {
					const v = scale(d, 1.6);
					const w = matVec(m, v);
					const a = lineAngle(v, w);
					const k = a === null ? 0 : Math.max(0, 1 - deg(a) / 12);
					const c = base.clone().lerp(hot, k);
					pts.push([0, 0, 0], w);
					cols.push(c, c);
				}
				b.coloredSegments(pts, cols, 0.85);
			}
			// eigenvectors and their images
			e.real.forEach((ev, k) => {
				const color = C.eig[k % 3];
				if (ev.vectors.length > 2) return;
				ev.vectors.forEach((v, idx) => {
					const v2 = scale(v, 2);
					const mu = 1 - t + t * ev.value;
					const sub = ev.vectors.length > 1 ? `${k + 1}.${idx + 1}` : `${k + 1}`;
					b.arrow(v2, color, { radius: 0.025, opacity: 0.45 });
					b.arrow(scale(v2, mu), color, { label: `λ${sub}v`, radius: 0.05 });
				});
			});
			if (o.probe) {
				const w = matVec(m, o.pv);
				b.arrow(o.pv, '#a1a1aa', { label: 'v', radius: 0.035 });
				b.arrow(w, C.u, { label: t === 1 ? 'Av' : 'M(t)v', radius: 0.045 });
				b.handle('pv', o.pv, '#a1a1aa', (p) => (matrix.pv = snap3(p)));
			}
		});
	});

	const probe = $derived.by(() => {
		const v = [...matrix.pv] as Vec3;
		const w = matVec(A, v);
		const a = lineAngle(v, w);
		return { v, w, a };
	});

	const sup = (n: number) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
	const polyStr = $derived.by(() => {
		const [c2, c1, c0] = E.charPoly;
		const term = (c: number, p: string) => {
			if (Math.abs(c) < 1e-12) return '';
			const s = c < 0 ? ' − ' : ' + ';
			const a = Math.abs(c);
			return `${s}${p && Math.abs(a - 1) < 1e-12 ? '' : fmt(a, 3)}${p}`;
		};
		return `λ³${term(c2, 'λ²')}${term(c1, 'λ')}${term(c0, '')} = 0`;
	});
</script>

<Section title="Matriks A">
	<MatrixInput A={matrix.A} />
	<MatrixPresets onpick={(P) => (matrix.A = P)} />
</Section>

<TimeControl />

<Section title="Nilai & vektor eigen">
	<div class="bg-muted/50 rounded-lg border px-3 py-2 font-mono text-xs">
		<div class="text-muted-foreground mb-0.5 font-sans">Persamaan karakteristik det(λI − A) = 0</div>
		{polyStr}
	</div>
	<div class="space-y-2">
		{#each E.real as ev, k (k)}
			<div class="rounded-lg border p-2.5" style:border-left={`3px solid ${C.eig[k % 3]}`}>
				<div class="flex flex-wrap items-center gap-2">
					<span class="font-mono text-sm font-semibold" style:color={C.eig[k % 3]}>λ{k + 1} = {fmt(ev.value, 4)}</span>
					<Badge variant="secondary">multiplisitas aljabar {ev.algebraic}</Badge>
					<Badge variant="outline">geometrik {ev.vectors.length}</Badge>
				</div>
				<div class="text-muted-foreground mt-1.5 space-y-0.5 font-mono text-xs">
					{#if ev.vectors.length === 3}
						<div>Setiap vektor tak-nol adalah vektor eigen (A = λI).</div>
					{:else}
						{#each ev.vectors as v, i (i)}
							<div>v{sup(k + 1)}{ev.vectors.length > 1 ? `.${i + 1}` : ''} = {fmtVec(v, 3)}</div>
						{/each}
						{#if ev.vectors.length === 2}
							<div class="font-sans">Ruang eigennya sebuah bidang.</div>
						{/if}
					{/if}
					{#if ev.vectors.length < ev.algebraic}
						<div class="font-sans text-amber-600 dark:text-amber-400">
							Defektif: vektor eigen kurang dari multiplisitasnya — A tidak dapat didiagonalkan.
						</div>
					{/if}
				</div>
			</div>
		{/each}
		{#if E.complex}
			<div class="rounded-lg border p-2.5" style:border-left={`3px solid ${ROT}`}>
				<div class="font-mono text-sm font-semibold" style:color={ROT}>λ = {fmtComplex(E.complex, 3)}</div>
				<p class="text-muted-foreground mt-1 text-xs leading-relaxed">
					Sepasang nilai eigen kompleks: tidak ada vektor eigen real untuknya. Pada bidang ungu A bekerja
					sebagai rotasi ±{fmt(deg(Math.atan2(E.complex.im, E.complex.re)), 1)}° dengan skala {fmt(
						Math.hypot(E.complex.re, E.complex.im),
						3
					)}.
				</p>
			</div>
		{/if}
	</div>
</Section>

<Section title="Tampilkan">
	<div class="space-y-1">
		<ToggleRow bind:checked={matrix.eigenLines} label="Garis/bidang eigen" color={C.eig[0]} />
		<ToggleRow bind:checked={matrix.samples} label="Sampel arah v ↦ Av" color="#a1a1aa" />
		<ToggleRow bind:checked={matrix.probeEig} label="Vektor uji v (bisa diseret)" color={C.u} />
	</div>
	<p class="text-muted-foreground text-xs leading-relaxed">
		Vektor eigen adalah arah yang <b>tidak berbelok</b> saat ditransformasi: Av = λv. Sampel arah yang hampir
		tetap pada garisnya diwarnai jingga.
	</p>
	{#if matrix.probeEig}
		<VectorInput v={matrix.pv} name="v" color="#a1a1aa" />
		<Stats
			items={[
				{ label: 'Av', value: fmtVec(probe.w), color: C.u },
				{
					label: 'sudut garis v dan Av',
					value: probe.a === null ? '—' : `${fmt(deg(probe.a), 1)}°`,
					strong: true
				}
			]}
		/>
		{#if probe.a !== null && deg(probe.a) < 0.5}
			<p class="text-xs font-medium text-emerald-600 dark:text-emerald-400">
				v searah dengan Av → v adalah vektor eigen (λ ≈ {fmt(dot(probe.v, probe.w) / dot(probe.v, probe.v), 3)}).
			</p>
		{/if}
	{/if}
</Section>
