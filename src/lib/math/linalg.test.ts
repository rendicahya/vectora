import { describe, expect, it } from 'vitest';
import {
	clipLineToBox,
	cofactorTerms,
	cross,
	det,
	dot,
	eigen,
	identity,
	inverse,
	matMul,
	matVec,
	norm,
	planeBoxPolygon,
	planePlaneLine,
	rank,
	scale,
	solveCubic,
	solveSystem,
	sub,
	type Mat3,
	type Vec3
} from './linalg';
import { fmt, fmtComplex } from './format';

const close = (a: number, b: number, eps = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(eps);
const closeVec = (a: Vec3, b: Vec3, eps = 1e-6) => expect(norm(sub(a, b))).toBeLessThan(eps);

function checkEigenpairs(A: Mat3) {
	const r = eigen(A);
	for (const e of r.real)
		for (const v of e.vectors) {
			close(norm(v), 1);
			closeVec(matVec(A, v), scale(v, e.value), 1e-6);
		}
	return r;
}

describe('basics', () => {
	it('cross and det', () => {
		expect(cross([1, 0, 0], [0, 1, 0])).toEqual([0, 0, 1]);
		const A: Mat3 = [
			[2, 0, 1],
			[1, 3, 2],
			[1, 1, 2]
		];
		close(det(A), 6);
		const t = cofactorTerms(A);
		close(t[0] + t[1] + t[2], det(A));
		const inv = inverse(A)!;
		const I = matMul(A, inv);
		I.forEach((row, i) => row.forEach((x, j) => close(x, i === j ? 1 : 0)));
		expect(inverse([
			[1, 2, 3],
			[2, 4, 6],
			[0, 0, 1]
		])).toBeNull();
	});

	it('rank', () => {
		expect(rank(identity())).toBe(3);
		expect(rank([[1, 2, 3], [2, 4, 6], [0, 0, 1]])).toBe(2);
		expect(rank([[1, 2, 3], [2, 4, 6], [3, 6, 9]])).toBe(1);
		expect(rank([[0, 0, 0], [0, 0, 0], [0, 0, 0]])).toBe(0);
	});
});

describe('solveCubic', () => {
	it('three distinct roots', () => {
		// (x-1)(x-2)(x-3) = x³ - 6x² + 11x - 6
		const { real, complex } = solveCubic(-6, 11, -6);
		expect(complex).toBeNull();
		[3, 2, 1].forEach((r, i) => close(real[i], r, 1e-9));
	});
	it('double root', () => {
		// (x-2)²(x-3) = x³ - 7x² + 16x - 12
		const { real } = solveCubic(-7, 16, -12);
		[3, 2, 2].forEach((r, i) => close(real[i], r, 1e-6));
	});
	it('complex pair', () => {
		// (x-1)(x² + 1) = x³ - x² + x - 1
		const { real, complex } = solveCubic(-1, 1, -1);
		expect(real).toHaveLength(1);
		close(real[0], 1, 1e-9);
		close(complex!.re, 0, 1e-9);
		close(complex!.im, 1, 1e-9);
	});
});

describe('eigen', () => {
	it('identity: one eigenvalue, 3D eigenspace', () => {
		const r = checkEigenpairs(identity());
		expect(r.real).toHaveLength(1);
		expect(r.real[0].value).toBe(1);
		expect(r.real[0].algebraic).toBe(3);
		expect(r.real[0].vectors).toHaveLength(3);
	});

	it('symmetric matrix with repeated eigenvalue', () => {
		const r = checkEigenpairs([
			[2, 1, 0],
			[1, 2, 0],
			[0, 0, 3]
		]);
		expect(r.real.map((e) => [e.value, e.algebraic, e.vectors.length])).toEqual([
			[3, 2, 2],
			[1, 1, 1]
		]);
	});

	it('defective shear', () => {
		const r = checkEigenpairs([
			[1, 1, 0],
			[0, 1, 0],
			[0, 0, 1]
		]);
		expect(r.real).toHaveLength(1);
		expect(r.real[0].algebraic).toBe(3);
		expect(r.real[0].vectors).toHaveLength(2);
	});

	it('rotation about z has a complex pair and invariant xy-plane', () => {
		const c = Math.cos(Math.PI / 4);
		const r = checkEigenpairs([
			[c, -c, 0],
			[c, c, 0],
			[0, 0, 1]
		]);
		expect(r.real).toHaveLength(1);
		expect(r.real[0].value).toBe(1);
		closeVec(r.real[0].vectors[0], [0, 0, 1]);
		close(r.complex!.re, c);
		close(r.complex!.im, c);
		closeVec(r.invariantPlaneNormal!, [0, 0, 1]);
	});

	it('general non-symmetric matrices', () => {
		checkEigenpairs([
			[1, 2, 0],
			[0.5, 1, 1],
			[0, 1, 2]
		]);
		checkEigenpairs([
			[4, -2, 1],
			[3, 6, -4],
			[2, 1, 0]
		]);
		const r = checkEigenpairs([
			[1, 0, 0],
			[0, 1, 0],
			[0, 0, 0]
		]);
		expect(r.real.map((e) => e.value)).toEqual([1, 0]);
	});

	it('random matrices satisfy Av = λv', () => {
		let seed = 7;
		const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 6 - 3;
		for (let k = 0; k < 200; k++) {
			const A = [0, 1, 2].map(() => [rnd(), rnd(), rnd()]) as Mat3;
			const r = checkEigenpairs(A);
			const count = r.real.reduce((s, e) => s + e.algebraic, 0) + (r.complex ? 2 : 0);
			expect(count).toBe(3);
		}
	});
});

describe('solveSystem', () => {
	it('unique', () => {
		const r = solveSystem(
			[
				[1, 1, 1],
				[0, 2, 5],
				[2, 5, -1]
			],
			[6, -4, 27]
		);
		expect(r.solution.kind).toBe('unique');
		if (r.solution.kind === 'unique') closeVec(r.solution.point, [5, 3, -2]);
	});
	it('line of solutions', () => {
		const A: Mat3 = [
			[1, 1, 1],
			[1, -1, 0],
			[2, 0, 1]
		];
		const r = solveSystem(A, [3, 0, 3]);
		expect(r.solution.kind).toBe('line');
		if (r.solution.kind === 'line') {
			const { point, dir } = r.solution;
			closeVec(matVec(A, point), [3, 0, 3]);
			closeVec(matVec(A, dir), [0, 0, 0]);
		}
	});
	it('inconsistent', () => {
		const r = solveSystem(
			[
				[1, 1, 1],
				[1, 1, 1],
				[0, 0, 1]
			],
			[1, 2, 0]
		);
		expect(r.solution.kind).toBe('none');
		expect(r.rankA).toBe(2);
		expect(r.rankAug).toBe(3);
	});
});

describe('geometry', () => {
	it('plane through cube centre gives a polygon on the plane', () => {
		const n: Vec3 = [1, 1, 1];
		const poly = planeBoxPolygon(n, 0, 2);
		expect(poly).toHaveLength(6);
		poly.forEach((p) => close(dot(n, p), 0));
		expect(planeBoxPolygon([0, 0, 1], 5, 2)).toHaveLength(0);
		expect(planeBoxPolygon([0, 0, 1], 0, 2)).toHaveLength(4);
	});
	it('clip line', () => {
		const seg = clipLineToBox([0, 0, 0], [1, 0, 0], 3)!;
		closeVec(seg[0], [-3, 0, 0]);
		closeVec(seg[1], [3, 0, 0]);
		expect(clipLineToBox([0, 5, 0], [1, 0, 0], 3)).toBeNull();
	});
	it('plane-plane line', () => {
		const l = planePlaneLine([1, 0, 0], 1, [0, 1, 0], 2)!;
		close(l.point[0], 1);
		close(l.point[1], 2);
		expect(planePlaneLine([1, 0, 0], 1, [2, 0, 0], 5)).toBeNull();
	});
});

describe('format', () => {
	it('formats numbers', () => {
		expect(fmt(1.005)).toBe('1');
		expect(fmt(-0.0001)).toBe('0');
		expect(fmt(-2.5)).toBe('−2.5');
		expect(fmt(3)).toBe('3');
		expect(fmtComplex({ re: 0.71, im: 0.71 })).toBe('0.71 ± 0.71i');
	});
});
