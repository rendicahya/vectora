import type { Complex, Vec3 } from './linalg';

/** Compact number: up to `digits` decimals, trailing zeros trimmed, proper minus sign. */
export function fmt(x: number, digits = 2): string {
	if (!Number.isFinite(x)) return '—';
	const f = 10 ** digits;
	let r = Math.round(x * f) / f;
	if (Object.is(r, -0) || r === 0) r = 0;
	return r.toFixed(digits).replace(/\.?0+$/, '').replace('-', '−');
}

export const fmtVec = (v: Vec3, digits = 2) => `(${v.map((x) => fmt(x, digits)).join(', ')})`;

export function fmtComplex(c: Complex, digits = 2): string {
	const re = fmt(c.re, digits);
	const im = fmt(Math.abs(c.im), digits);
	if (re === '0') return `${c.im < 0 ? '−' : ''}${im}i`;
	return `${re} ${c.im < 0 ? '−' : '±'} ${im}i`;
}

export const deg = (rad: number) => (rad * 180) / Math.PI;

/** Snap to a grid step (used while dragging handles). */
export const snap = (x: number, step = 0.1) => Math.round(x / step) * step;
