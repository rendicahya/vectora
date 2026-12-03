/**
 * Small, dependency-free 3D linear algebra toolkit.
 * Matrices are row-major: A[i][j] is row i, column j.
 */

export type Vec3 = [number, number, number];
export type Mat3 = [Vec3, Vec3, Vec3];

// ---------- vectors ----------

export const vec = (x = 0, y = 0, z = 0): Vec3 => [x, y, z];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
export const norm = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export const lerpVec = (a: Vec3, b: Vec3, t: number): Vec3 => add(scale(a, 1 - t), scale(b, t));

export function normalize(a: Vec3): Vec3 {
	const n = norm(a);
	return n < 1e-12 ? [0, 0, 0] : scale(a, 1 / n);
}

/** Angle between a and b in radians, or null if either is the zero vector. */
export function angle(a: Vec3, b: Vec3): number | null {
	const na = norm(a);
	const nb = norm(b);
	if (na < 1e-12 || nb < 1e-12) return null;
	return Math.acos(Math.min(1, Math.max(-1, dot(a, b) / (na * nb))));
}

/** Orthogonal projection of a onto b (zero if b is zero). */
export function project(a: Vec3, b: Vec3): Vec3 {
	const bb = dot(b, b);
	return bb < 1e-24 ? [0, 0, 0] : scale(b, dot(a, b) / bb);
}

/** Any unit vector perpendicular to n. */
export function perpendicular(n: Vec3): Vec3 {
	const a: Vec3 = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
	return normalize(cross(n, a));
}

// ---------- matrices ----------

export const identity = (): Mat3 => [
	[1, 0, 0],
	[0, 1, 0],
	[0, 0, 1]
];

export const cloneMat = (A: Mat3): Mat3 => A.map((r) => [...r]) as Mat3;
export const col = (A: Mat3, j: number): Vec3 => [A[0][j], A[1][j], A[2][j]];
export const fromColumns = (c0: Vec3, c1: Vec3, c2: Vec3): Mat3 => [
	[c0[0], c1[0], c2[0]],
	[c0[1], c1[1], c2[1]],
	[c0[2], c1[2], c2[2]]
];
export const transpose = (A: Mat3): Mat3 => fromColumns(A[0], A[1], A[2]);
export const matVec = (A: Mat3, x: Vec3): Vec3 => [dot(A[0], x), dot(A[1], x), dot(A[2], x)];
export const matMul = (A: Mat3, B: Mat3): Mat3 =>
	fromColumns(matVec(A, col(B, 0)), matVec(A, col(B, 1)), matVec(A, col(B, 2)));
export const trace = (A: Mat3): number => A[0][0] + A[1][1] + A[2][2];
export const det = (A: Mat3): number => dot(A[0], cross(A[1], A[2]));
export const maxAbs = (A: number[][]): number =>
	Math.max(0, ...A.flatMap((r) => r.map((x) => Math.abs(x))));

/** (1 − t)·I + t·A: the straight-line path from the identity to A. */
export function lerpMat(A: Mat3, t: number): Mat3 {
	const I = identity();
	return A.map((r, i) => r.map((x, j) => (1 - t) * I[i][j] + t * x)) as Mat3;
}

export function inverse(A: Mat3): Mat3 | null {
	const d = det(A);
	if (Math.abs(d) < 1e-12 * Math.max(1, maxAbs(A)) ** 3) return null;
	// rows of the inverse are cross products of the columns
	const c0 = col(A, 0);
	const c1 = col(A, 1);
	const c2 = col(A, 2);
	return [scale(cross(c1, c2), 1 / d), scale(cross(c2, c0), 1 / d), scale(cross(c0, c1), 1 / d)];
}

/** Cofactor expansion along the first row — the three terms that sum to det(A). */
export function cofactorTerms(A: Mat3): [number, number, number] {
	const [[a, b, c], [d, e, f], [g, h, i]] = A;
	return [a * (e * i - f * h), -b * (d * i - f * g), c * (d * h - e * g)];
}

// ---------- elimination ----------

export interface Rref {
	R: number[][];
	pivots: number[];
}

/** Reduced row echelon form with partial pivoting. Entries below `tol` count as zero. */
export function rref(M: number[][], tol?: number): Rref {
	const R = M.map((r) => [...r]);
	const rows = R.length;
	const cols = R[0]?.length ?? 0;
	const eps = tol ?? 1e-9 * Math.max(1, maxAbs(M));
	const pivots: number[] = [];
	let r = 0;
	for (let c = 0; c < cols && r < rows; c++) {
		let best = r;
		for (let i = r + 1; i < rows; i++) if (Math.abs(R[i][c]) > Math.abs(R[best][c])) best = i;
		if (Math.abs(R[best][c]) <= eps) {
			for (let i = r; i < rows; i++) R[i][c] = 0;
			continue;
		}
		[R[r], R[best]] = [R[best], R[r]];
		const p = R[r][c];
		for (let j = c; j < cols; j++) R[r][j] /= p;
		for (let i = 0; i < rows; i++) {
			if (i === r) continue;
			const f = R[i][c];
			if (f === 0) continue;
			for (let j = c; j < cols; j++) R[i][j] -= f * R[r][j];
			R[i][c] = 0;
		}
		pivots.push(c);
		r++;
	}
	return { R, pivots };
}

export const rank = (M: number[][], tol?: number): number => rref(M, tol).pivots.length;

/** Basis of the null space of an m×3 matrix (unnormalised). */
export function nullspace(M: number[][], tol?: number): Vec3[] {
	const { R, pivots } = rref(M, tol);
	const free = [0, 1, 2].filter((c) => !pivots.includes(c));
	return free.map((f) => {
		const v: Vec3 = [0, 0, 0];
		v[f] = 1;
		pivots.forEach((p, row) => (v[p] = -R[row][f]));
		return v;
	});
}

/** Gram–Schmidt; drops (near-)dependent vectors. */
export function orthonormalize(vs: Vec3[]): Vec3[] {
	const out: Vec3[] = [];
	for (const v of vs) {
		let w = v;
		for (const u of out) w = sub(w, scale(u, dot(w, u)));
		if (norm(w) > 1e-9) out.push(normalize(w));
	}
	return out;
}

// ---------- eigen ----------

export interface Complex {
	re: number;
	im: number;
}

/** Real roots of x³ + a x² + b x + c = 0 plus a complex pair if present. */
export function solveCubic(a: number, b: number, c: number): { real: number[]; complex: Complex | null } {
	// scale so the coefficients are O(1) and tolerances are meaningful
	const s = Math.max(1, Math.abs(a), Math.sqrt(Math.abs(b)), Math.cbrt(Math.abs(c)));
	const A = a / s;
	const B = b / (s * s);
	const C = c / (s * s * s);
	const shift = -A / 3;
	const p = B - (A * A) / 3;
	const q = (2 * A * A * A) / 27 - (A * B) / 3 + C;
	const disc = (q / 2) ** 2 + (p / 3) ** 3;
	const tiny = 1e-12;
	let real: number[];
	let complex: Complex | null = null;

	if (Math.abs(p) < 1e-9 && Math.abs(q) < 1e-9) {
		real = [0, 0, 0];
	} else if (Math.abs(disc) < tiny) {
		// double root
		real = [(3 * q) / p, (-3 * q) / (2 * p), (-3 * q) / (2 * p)];
	} else if (disc < 0) {
		const r = 2 * Math.sqrt(-p / 3);
		const phi = Math.acos(Math.min(1, Math.max(-1, ((3 * q) / (2 * p)) * Math.sqrt(-3 / p))) );
		real = [0, 1, 2].map((k) => r * Math.cos(phi / 3 - (2 * Math.PI * k) / 3));
	} else {
		const sq = Math.sqrt(disc);
		const u = Math.cbrt(-q / 2 + sq);
		const v = Math.cbrt(-q / 2 - sq);
		real = [u + v];
		complex = { re: -(u + v) / 2, im: (Math.sqrt(3) / 2) * Math.abs(u - v) };
	}

	// polish real roots with Newton on the scaled polynomial
	const f = (x: number) => ((x + A) * x + B) * x + C;
	const df = (x: number) => (3 * x + 2 * A) * x + B;
	real = real.map((t) => {
		let x = t + shift;
		for (let k = 0; k < 3; k++) {
			const d = df(x);
			if (Math.abs(d) < 1e-6) break;
			const nx = x - f(x) / d;
			if (!Number.isFinite(nx)) break;
			x = nx;
		}
		return x * s;
	});
	if (complex) complex = { re: (complex.re + shift) * s, im: complex.im * s };
	real.sort((x, y) => y - x);
	return { real, complex };
}

export interface RealEigen {
	value: number;
	/** algebraic multiplicity */
	algebraic: number;
	/** orthonormal basis of the eigenspace (its length is the geometric multiplicity) */
	vectors: Vec3[];
}

export interface EigenResult {
	/** coefficients of det(λI − A) = λ³ + c2 λ² + c1 λ + c0 */
	charPoly: [number, number, number];
	real: RealEigen[];
	/** the eigenvalue with positive imaginary part (its conjugate is also an eigenvalue) */
	complex: Complex | null;
	/** normal of the real 2D plane on which A acts like a rotation-scaling (complex case only) */
	invariantPlaneNormal: Vec3 | null;
}

export function charPoly(A: Mat3): [number, number, number] {
	const [[a, b, c], [d, e, f], [g, h, i]] = A;
	const minors = a * e - b * d + (a * i - c * g) + (e * i - f * h);
	return [-trace(A), minors, -det(A)];
}

export function eigen(A: Mat3): EigenResult {
	const cp = charPoly(A);
	const { real, complex } = solveCubic(cp[0], cp[1], cp[2]);
	const scaleA = Math.max(1, maxAbs(A));

	// group roots that coincide numerically
	const groups: { value: number; algebraic: number }[] = [];
	for (const r of real) {
		const g = groups.find((g) => Math.abs(g.value - r) < 1e-6 * scaleA);
		if (g) {
			g.value = (g.value * g.algebraic + r) / (g.algebraic + 1);
			g.algebraic++;
		} else groups.push({ value: r, algebraic: 1 });
	}

	const realEigen: RealEigen[] = groups.map(({ value, algebraic }) => {
		const M = A.map((r, i) => r.map((x, j) => x - (i === j ? value : 0)));
		let basis = orthonormalize(nullspace(M, 1e-7 * scaleA));
		if (basis.length === 0) basis = [fallbackEigenvector(M as Mat3)];
		return { value: clean(value), algebraic, vectors: basis.slice(0, algebraic).map(tidy) };
	});

	let invariantPlaneNormal: Vec3 | null = null;
	if (complex && realEigen.length === 1) {
		const lam = realEigen[0].value;
		const M = A.map((r, i) => r.map((x, j) => x - (i === j ? lam : 0))) as Mat3;
		const cs = [col(M, 0), col(M, 1), col(M, 2)];
		let best: Vec3 = [0, 0, 0];
		for (let i = 0; i < 3; i++)
			for (let j = i + 1; j < 3; j++) {
				const n = cross(cs[i], cs[j]);
				if (norm(n) > norm(best)) best = n;
			}
		invariantPlaneNormal = norm(best) > 1e-12 ? tidy(normalize(best)) : null;
	}

	return {
		charPoly: cp,
		real: realEigen,
		complex: complex ? { re: clean(complex.re), im: clean(complex.im) } : null,
		invariantPlaneNormal
	};
}

/** For a (numerically) rank-2 M, the cross product of its two most independent rows spans the null space. */
function fallbackEigenvector(M: Mat3): Vec3 {
	let best: Vec3 = [1, 0, 0];
	let bestN = 0;
	for (let i = 0; i < 3; i++)
		for (let j = i + 1; j < 3; j++) {
			const c = cross(M[i], M[j]);
			const n = norm(c);
			if (n > bestN) {
				bestN = n;
				best = c;
			}
		}
	return normalize(best);
}

/** Round tiny noise away so displayed values look clean. */
export function clean(x: number, eps = 1e-10): number {
	const r = Math.round(x);
	if (Math.abs(x - r) < eps * Math.max(1, Math.abs(x))) return r === 0 ? 0 : r;
	return x;
}

/** Normalised vector with a consistent sign (first significant component positive) and noise removed. */
function tidy(v: Vec3): Vec3 {
	let w = normalize(v);
	const first = w.find((x) => Math.abs(x) > 1e-9) ?? 0;
	if (first < 0) w = scale(w, -1);
	return w.map((x) => (Math.abs(x) < 1e-12 ? 0 : clean(x))) as Vec3;
}

// ---------- linear systems ----------

export type Solution =
	| { kind: 'unique'; point: Vec3 }
	| { kind: 'line'; point: Vec3; dir: Vec3 }
	| { kind: 'plane'; point: Vec3; normal: Vec3 }
	| { kind: 'all' }
	| { kind: 'none' };

export interface SystemResult {
	solution: Solution;
	rankA: number;
	rankAug: number;
}

export function solveSystem(A: Mat3, b: Vec3): SystemResult {
	const aug = A.map((r, i) => [...r, b[i]]);
	const tol = 1e-9 * Math.max(1, maxAbs(aug));
	const { R, pivots } = rref(aug, tol);
	const rankAug = pivots.length;
	const rankA = pivots.filter((p) => p < 3).length;
	if (rankAug > rankA) return { solution: { kind: 'none' }, rankA, rankAug };

	const point: Vec3 = [0, 0, 0];
	pivots.forEach((p, row) => (point[p] = R[row][3]));
	const ns = orthonormalize(nullspace(A, tol));
	const p = point.map((x) => clean(x)) as Vec3;
	let solution: Solution;
	if (ns.length === 0) solution = { kind: 'unique', point: p };
	else if (ns.length === 1) solution = { kind: 'line', point: p, dir: ns[0] };
	else if (ns.length === 2) solution = { kind: 'plane', point: p, normal: normalize(cross(ns[0], ns[1])) };
	else solution = { kind: 'all' };
	return { solution, rankA, rankAug };
}

// ---------- geometry helpers ----------

/** Polygon where the plane n·x = d cuts the cube [−L, L]³, ordered around its centre. */
export function planeBoxPolygon(n: Vec3, d: number, L: number): Vec3[] {
	if (norm(n) < 1e-12) return [];
	const corners: Vec3[] = [];
	for (const x of [-L, L]) for (const y of [-L, L]) for (const z of [-L, L]) corners.push([x, y, z]);
	const pts: Vec3[] = [];
	const pushUnique = (p: Vec3) => {
		if (!pts.some((q) => norm(sub(p, q)) < 1e-9 * Math.max(1, L))) pts.push(p);
	};
	for (let i = 0; i < 8; i++)
		for (let j = i + 1; j < 8; j++) {
			// cube edges differ in exactly one coordinate
			const diff = sub(corners[i], corners[j]).filter((x) => x !== 0).length;
			if (diff !== 1) continue;
			const p = corners[i];
			const q = corners[j];
			const fp = dot(n, p) - d;
			const fq = dot(n, q) - d;
			if (fp === 0) pushUnique(p);
			if (fq === 0) pushUnique(q);
			if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) pushUnique(lerpVec(p, q, fp / (fp - fq)));
		}
	if (pts.length < 3) return [];
	const c = scale(pts.reduce(add, [0, 0, 0] as Vec3), 1 / pts.length);
	const u = perpendicular(n);
	const w = cross(normalize(n), u);
	return pts
		.map((p) => ({ p, a: Math.atan2(dot(sub(p, c), w), dot(sub(p, c), u)) }))
		.sort((x, y) => x.a - y.a)
		.map((x) => x.p);
}

/** Clip the line p + s·dir to the cube [−L, L]³. Returns the two end points or null. */
export function clipLineToBox(p: Vec3, dir: Vec3, L: number): [Vec3, Vec3] | null {
	let lo = -Infinity;
	let hi = Infinity;
	for (let k = 0; k < 3; k++) {
		if (Math.abs(dir[k]) < 1e-12) {
			if (p[k] < -L || p[k] > L) return null;
			continue;
		}
		let a = (-L - p[k]) / dir[k];
		let b = (L - p[k]) / dir[k];
		if (a > b) [a, b] = [b, a];
		lo = Math.max(lo, a);
		hi = Math.min(hi, b);
	}
	if (lo > hi) return null;
	return [add(p, scale(dir, lo)), add(p, scale(dir, hi))];
}

/** Intersection line of planes n1·x = d1 and n2·x = d2 (null when parallel). */
export function planePlaneLine(n1: Vec3, d1: number, n2: Vec3, d2: number): { point: Vec3; dir: Vec3 } | null {
	const dir = cross(n1, n2);
	const dd = dot(dir, dir);
	if (dd < 1e-12 * Math.max(1, dot(n1, n1) * dot(n2, n2))) return null;
	// point = (d1 (n2×dir) + d2 (dir×n1)) / |dir|²
	const point = scale(add(scale(cross(n2, dir), d1), scale(cross(dir, n1), d2)), 1 / dd);
	return { point, dir: normalize(dir) };
}
