import type { Mat3, Vec3 } from '$lib/math/linalg';

export type Tab = 'vektor' | 'transformasi' | 'determinan' | 'eigen' | 'spl';

export const view = $state({
	tab: 'vektor' as Tab,
	grid: true,
	labels: true,
	autoRotate: false
});

export const vectors = $state({
	u: [2, 1, 1] as Vec3,
	v: [0.5, 2.5, 0] as Vec3,
	sum: true,
	diff: false,
	cross: true,
	proj: false,
	area: true
});

/** The matrix shared by the Transformasi, Determinan and Eigen tabs. */
export const matrix = $state({
	A: [
		[1, 1, 0],
		[0, 1, 0],
		[0, 0, 1.5]
	] as Mat3,
	/** animation parameter: shows M(t) = (1 − t)I + tA */
	t: 1,
	playing: false,
	// Transformasi
	lattice: true,
	cube: true,
	basis: true,
	probe: false,
	x: [1, 1, 1] as Vec3,
	// Determinan
	ghostCube: true,
	// Eigen
	samples: true,
	eigenLines: true,
	probeEig: true,
	pv: [1.5, 0.5, 1] as Vec3
});

export const system = $state({
	A: [
		[1, 1, 1],
		[0, 2, 5],
		[2, 5, -1]
	] as Mat3,
	b: [6, -4, 27] as Vec3,
	show: [true, true, true],
	solution: true,
	pairLines: false
});

let raf = 0;

/** Animate t from 0 → 1 over ~1.6 s. */
export function playTransform() {
	cancelAnimationFrame(raf);
	if (matrix.t >= 1) matrix.t = 0;
	matrix.playing = true;
	let last = performance.now();
	const step = (now: number) => {
		const dt = (now - last) / 1000;
		last = now;
		matrix.t = Math.min(1, matrix.t + dt / 1.6);
		if (matrix.t < 1 && matrix.playing) raf = requestAnimationFrame(step);
		else matrix.playing = false;
	};
	raf = requestAnimationFrame(step);
}

export function pauseTransform() {
	cancelAnimationFrame(raf);
	matrix.playing = false;
}
