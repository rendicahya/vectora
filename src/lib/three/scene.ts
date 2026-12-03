import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import type { Vec3 } from '$lib/math/linalg';
import { cross, norm, perpendicular, sub, normalize } from '$lib/math/linalg';

/** World extent: axes and clipping box span [−EXTENT, EXTENT]. */
export const EXTENT = 5;

export const C = {
	x: '#ef4444',
	y: '#22c55e',
	z: '#3b82f6',
	u: '#f97316',
	v: '#8b5cf6',
	sum: '#eab308',
	diff: '#14b8a6',
	cross: '#ec4899',
	proj: '#06b6d4',
	eig: ['#f59e0b', '#a855f7', '#14b8a6'],
	plane: ['#ef4444', '#22c55e', '#3b82f6'],
	solution: '#f59e0b'
} as const;

type DragFn = (p: Vec3) => void;

interface Handle {
	mesh: THREE.Mesh;
	onDrag: DragFn;
}

const v3 = (p: Vec3) => new THREE.Vector3(p[0], p[1], p[2]);

// Shared unit geometries for arrows/handles (never disposed).
const SHAFT = new THREE.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0);
const HEAD = new THREE.ConeGeometry(1, 1, 22).translate(0, 0.5, 0);
const BALL = new THREE.SphereGeometry(1, 24, 16);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

export interface ArrowOpts {
	from?: Vec3;
	label?: string;
	radius?: number;
	opacity?: number;
}

export interface LineOpts {
	dashed?: boolean;
	opacity?: number;
}

/** Imperative drawing API handed to each mode's build function. */
export class Builder {
	constructor(
		private scene: Scene3D,
		private group: THREE.Group,
		readonly dark: boolean
	) {}

	private add<T extends THREE.Object3D>(o: T): T {
		this.group.add(o);
		return o;
	}

	arrow(to: Vec3, color: string, opts: ArrowOpts = {}) {
		const from = opts.from ?? [0, 0, 0];
		const d = sub(to, from);
		const len = norm(d);
		const r = opts.radius ?? 0.035;
		const opacity = opts.opacity ?? 1;
		const g = new THREE.Group();
		g.position.copy(v3(from));
		if (len > 1e-6) {
			g.quaternion.setFromUnitVectors(Y_AXIS, v3(d).normalize());
			const headLen = Math.min(r * 7, len * 0.4);
			const headR = Math.min(r * 2.8, headLen * 0.45);
			const mat = this.scene.meshMat(color, opacity);
			if (len - headLen > 1e-6) {
				const shaft = new THREE.Mesh(SHAFT, mat);
				shaft.scale.set(r, len - headLen, r);
				g.add(shaft);
			}
			const head = new THREE.Mesh(HEAD, mat);
			head.position.y = len - headLen;
			head.scale.set(headR, headLen, headR);
			g.add(head);
		}
		this.add(g);
		if (opts.label) this.label(to, opts.label, color, len > 1e-6 ? v3(d).normalize() : undefined);
		return g;
	}

	/** Thick segment (cylinder) from a to b. */
	rod(a: Vec3, b: Vec3, color: string, radius = 0.03, opacity = 1) {
		const d = sub(b, a);
		const len = norm(d);
		if (len < 1e-9) return;
		const m = new THREE.Mesh(SHAFT, this.scene.meshMat(color, opacity));
		m.position.copy(v3(a));
		m.quaternion.setFromUnitVectors(Y_AXIS, v3(d).normalize());
		m.scale.set(radius, len, radius);
		return this.add(m);
	}

	line(a: Vec3, b: Vec3, color: string, opts: LineOpts = {}) {
		const geom = this.scene.track(new THREE.BufferGeometry().setFromPoints([v3(a), v3(b)]));
		const l = new THREE.Line(geom, this.scene.lineMat(color, opts.opacity ?? 1, opts.dashed));
		if (opts.dashed) l.computeLineDistances();
		return this.add(l);
	}

	/** Many line segments in one draw call. `pts` holds pairs of end points. */
	segments(pts: Vec3[], color: string, opacity = 1) {
		const arr = new Float32Array(pts.flat());
		const geom = this.scene.track(new THREE.BufferGeometry());
		geom.setAttribute('position', new THREE.BufferAttribute(arr, 3));
		return this.add(new THREE.LineSegments(geom, this.scene.lineMat(color, opacity)));
	}

	/** Segments with a colour per vertex. */
	coloredSegments(pts: Vec3[], colors: THREE.Color[], opacity = 1) {
		const geom = this.scene.track(new THREE.BufferGeometry());
		geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
		geom.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colors.flatMap((c) => [c.r, c.g, c.b])), 3));
		const mat = this.scene.track(
			new THREE.LineBasicMaterial({ vertexColors: true, transparent: opacity < 1, opacity })
		);
		return this.add(new THREE.LineSegments(geom, mat));
	}

	point(p: Vec3, color: string, radius = 0.07, label?: string) {
		const m = new THREE.Mesh(BALL, this.scene.meshMat(color, 1));
		m.position.copy(v3(p));
		m.scale.setScalar(radius);
		this.add(m);
		if (label) this.label(p, label, color);
		return m;
	}

	label(p: Vec3, text: string, color: string, dir?: THREE.Vector3) {
		const el = document.createElement('div');
		el.className = 'scene-label';
		el.textContent = text;
		el.style.color = color;
		const o = new CSS2DObject(el);
		const pos = v3(p);
		if (dir) pos.addScaledVector(dir, 0.28);
		else pos.add(new THREE.Vector3(0, 0, 0.22));
		o.position.copy(pos);
		return this.add(o);
	}

	/** Filled convex polygon (fan triangulated) with an outline. */
	polygon(pts: Vec3[], color: string, opacity = 0.25, outline = true) {
		if (pts.length < 3) return;
		const pos: number[] = [];
		for (let i = 1; i < pts.length - 1; i++) pos.push(...pts[0], ...pts[i], ...pts[i + 1]);
		const geom = this.scene.track(new THREE.BufferGeometry());
		geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
		geom.computeVertexNormals();
		const mesh = new THREE.Mesh(geom, this.scene.surfaceMat(color, opacity));
		mesh.renderOrder = 1;
		this.add(mesh);
		if (outline) {
			const loop: Vec3[] = [];
			pts.forEach((p, i) => loop.push(p, pts[(i + 1) % pts.length]));
			this.segments(loop, color, Math.min(1, opacity * 3));
		}
		return mesh;
	}

	/** Parallelogram spanned by a and b from origin o. */
	parallelogram(a: Vec3, b: Vec3, color: string, opacity = 0.2, o: Vec3 = [0, 0, 0]) {
		const p = (s: number, t: number): Vec3 => [
			o[0] + s * a[0] + t * b[0],
			o[1] + s * a[1] + t * b[1],
			o[2] + s * a[2] + t * b[2]
		];
		return this.polygon([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], color, opacity);
	}

	/** Parallelepiped spanned by the columns a, b, c. */
	parallelepiped(a: Vec3, b: Vec3, c: Vec3, color: string, opacity = 0.22) {
		const P = (i: number, j: number, k: number): Vec3 => [
			i * a[0] + j * b[0] + k * c[0],
			i * a[1] + j * b[1] + k * c[1],
			i * a[2] + j * b[2] + k * c[2]
		];
		const faces: [number, number, number][][] = [
			[[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]],
			[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
			[[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
			[[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]],
			[[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]],
			[[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]
		];
		const pos: number[] = [];
		for (const f of faces) {
			const [q0, q1, q2, q3] = f.map((ijk) => P(...ijk));
			pos.push(...q0, ...q1, ...q2, ...q0, ...q2, ...q3);
		}
		const geom = this.scene.track(new THREE.BufferGeometry());
		geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
		const mesh = new THREE.Mesh(geom, this.scene.surfaceMat(color, opacity));
		mesh.renderOrder = 1;
		this.add(mesh);
		const edges: Vec3[] = [];
		for (const [i, j, k] of [
			[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]
		] as const) {
			if (i === 0) edges.push(P(i, j, k), P(1, j, k));
			if (j === 0) edges.push(P(i, j, k), P(i, 1, k));
			if (k === 0) edges.push(P(i, j, k), P(i, j, 1));
		}
		this.segments(edges, color, Math.min(1, opacity * 3.5));
	}

	/** Translucent disc through the origin with the given normal. */
	disc(normal: Vec3, radius: number, color: string, opacity = 0.15) {
		const n = normalize(normal);
		const u = perpendicular(n);
		const w = cross(n, u);
		const pts: Vec3[] = [];
		for (let i = 0; i < 64; i++) {
			const a = (i / 64) * Math.PI * 2;
			const c = Math.cos(a) * radius;
			const s = Math.sin(a) * radius;
			pts.push([u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s]);
		}
		return this.polygon(pts, color, opacity);
	}

	/** Draggable sphere. `onDrag` receives the pointer position on a camera-facing plane. */
	handle(key: string, p: Vec3, color: string, onDrag: DragFn) {
		const m = new THREE.Mesh(BALL, this.scene.meshMat(color, 1, true));
		m.position.copy(v3(p));
		m.scale.setScalar(0.11);
		m.renderOrder = 3;
		this.add(m);
		this.scene.registerHandle(key, { mesh: m, onDrag });
		return m;
	}
}

export type BuildFn = (b: Builder) => void;

export class Scene3D {
	readonly renderer: THREE.WebGLRenderer;
	readonly labels: CSS2DRenderer;
	readonly scene = new THREE.Scene();
	readonly camera: THREE.PerspectiveCamera;
	readonly controls: OrbitControls;

	private staticGroup = new THREE.Group();
	private content = new THREE.Group();
	private disposables: { dispose(): void }[] = [];
	private meshMats = new Map<string, THREE.Material>();
	private lineMats = new Map<string, THREE.Material>();
	private handles = new Map<string, Handle>();
	private dragKey: string | null = null;
	private dragPlane = new THREE.Plane();
	private raycaster = new THREE.Raycaster();
	private pointer = new THREE.Vector2();
	private lastBuild: BuildFn | null = null;
	private frame = 0;
	private ro: ResizeObserver;
	private dark = false;
	private gridVisible = true;

	constructor(private container: HTMLElement) {
		this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
		this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		this.renderer.setClearColor(0x000000, 0);
		container.appendChild(this.renderer.domElement);
		this.renderer.domElement.style.display = 'block';
		this.renderer.domElement.style.touchAction = 'none';

		this.labels = new CSS2DRenderer();
		Object.assign(this.labels.domElement.style, {
			position: 'absolute',
			inset: '0',
			pointerEvents: 'none'
		});
		container.appendChild(this.labels.domElement);

		this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
		this.camera.up.set(0, 0, 1);
		this.controls = new OrbitControls(this.camera, this.renderer.domElement);
		this.controls.enableDamping = true;
		this.controls.dampingFactor = 0.08;
		this.controls.minDistance = 2;
		this.controls.maxDistance = 60;
		this.resetCamera();

		this.scene.add(new THREE.AmbientLight(0xffffff, 1.6));
		const sun = new THREE.DirectionalLight(0xffffff, 1.8);
		sun.position.set(5, 3, 10);
		this.scene.add(sun);
		const fill = new THREE.DirectionalLight(0xffffff, 0.6);
		fill.position.set(-6, -4, -3);
		this.scene.add(fill);

		this.scene.add(this.staticGroup, this.content);
		this.buildStatic();

		this.ro = new ResizeObserver(() => this.resize());
		this.ro.observe(container);
		this.resize();

		container.addEventListener('pointerdown', this.onPointerDown, { capture: true });
		this.renderer.domElement.addEventListener('pointermove', this.onHover);

		const loop = () => {
			this.frame = requestAnimationFrame(loop);
			this.controls.update();
			this.renderer.render(this.scene, this.camera);
			this.labels.render(this.scene, this.camera);
		};
		loop();
	}

	// ---------- public API ----------

	setContent(fn: BuildFn) {
		this.lastBuild = fn;
		this.content.clear(); // fires 'removed' on CSS2DObjects → their DOM nodes go away
		for (const d of this.disposables) d.dispose();
		this.disposables = [];
		this.handles.clear();
		fn(new Builder(this, this.content, this.dark));
	}

	setDark(dark: boolean) {
		if (dark === this.dark) return;
		this.dark = dark;
		this.buildStatic();
		if (this.lastBuild) this.setContent(this.lastBuild);
	}

	setGrid(v: boolean) {
		this.gridVisible = v;
		this.buildStatic();
	}

	setLabels(v: boolean) {
		this.labels.domElement.style.display = v ? '' : 'none';
	}

	setAutoRotate(v: boolean) {
		this.controls.autoRotate = v;
		this.controls.autoRotateSpeed = 1.2;
	}

	resetCamera() {
		this.camera.position.set(12.5, 7.5, 8);
		this.controls.target.set(0, 0, 0.6);
		this.controls.update();
	}

	dispose() {
		cancelAnimationFrame(this.frame);
		this.ro.disconnect();
		this.container.removeEventListener('pointerdown', this.onPointerDown, { capture: true });
		this.renderer.domElement.removeEventListener('pointermove', this.onHover);
		window.removeEventListener('pointermove', this.onDragMove);
		window.removeEventListener('pointerup', this.onDragEnd);
		this.content.clear();
		this.staticGroup.clear();
		for (const d of this.disposables) d.dispose();
		for (const m of [...this.meshMats.values(), ...this.lineMats.values()]) m.dispose();
		this.controls.dispose();
		this.renderer.dispose();
		this.renderer.domElement.remove();
		this.labels.domElement.remove();
	}

	// ---------- internals used by Builder ----------

	track<T extends { dispose(): void }>(o: T): T {
		this.disposables.push(o);
		return o;
	}

	meshMat(color: string, opacity: number, emissive = false): THREE.Material {
		const key = `${color}|${opacity}|${emissive}`;
		let m = this.meshMats.get(key);
		if (!m) {
			m = new THREE.MeshStandardMaterial({
				color,
				roughness: 0.45,
				metalness: 0.05,
				transparent: opacity < 1,
				opacity,
				emissive: emissive ? color : '#000000',
				emissiveIntensity: emissive ? 0.35 : 0
			});
			this.meshMats.set(key, m);
		}
		return m;
	}

	surfaceMat(color: string, opacity: number): THREE.Material {
		const key = `surf|${color}|${opacity}`;
		let m = this.meshMats.get(key);
		if (!m) {
			m = new THREE.MeshBasicMaterial({
				color,
				transparent: true,
				opacity,
				side: THREE.DoubleSide,
				depthWrite: false
			});
			this.meshMats.set(key, m);
		}
		return m;
	}

	lineMat(color: string, opacity: number, dashed = false): THREE.Material {
		const key = `${color}|${opacity}|${dashed}`;
		let m = this.lineMats.get(key);
		if (!m) {
			const common = { color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 };
			m = dashed
				? new THREE.LineDashedMaterial({ ...common, dashSize: 0.14, gapSize: 0.1 })
				: new THREE.LineBasicMaterial(common);
			this.lineMats.set(key, m);
		}
		return m;
	}

	registerHandle(key: string, h: Handle) {
		this.handles.set(key, h);
	}

	// ---------- static scenery: grid + axes ----------

	private buildStatic() {
		const g = this.staticGroup;
		g.traverse((o) => {
			if (o instanceof THREE.Line || o instanceof THREE.Mesh) {
				o.geometry.dispose();
				(o.material as THREE.Material).dispose();
			}
		});
		g.clear();
		const L = EXTENT;
		const minor = this.dark ? '#27272a' : '#e4e4e7';
		const major = this.dark ? '#3f3f46' : '#d4d4d8';

		if (this.gridVisible) {
			const minorPts: number[] = [];
			const majorPts: number[] = [];
			for (let i = -L; i <= L; i += 0.5) {
				if (i === 0) continue;
				const target = Number.isInteger(i) ? majorPts : minorPts;
				target.push(i, -L, 0, i, L, 0, -L, i, 0, L, i, 0);
			}
			for (const [pts, color] of [
				[minorPts, minor],
				[majorPts, major]
			] as const) {
				const geom = new THREE.BufferGeometry();
				geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3));
				g.add(new THREE.LineSegments(geom, new THREE.LineBasicMaterial({ color })));
			}
		}

		const axes: [Vec3, string, string][] = [
			[[1, 0, 0], C.x, 'x'],
			[[0, 1, 0], C.y, 'y'],
			[[0, 0, 1], C.z, 'z']
		];
		for (const [d, color, name] of axes) {
			const geom = new THREE.BufferGeometry().setFromPoints([v3(d).multiplyScalar(-L), v3(d).multiplyScalar(L)]);
			g.add(new THREE.Line(geom, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75 })));
			// small ticks every unit
			const tickPts: number[] = [];
			const side: Vec3 = name === 'z' ? [1, 0, 0] : [0, 0, 1];
			for (let i = -L; i <= L; i++) {
				if (i === 0) continue;
				const c = v3(d).multiplyScalar(i);
				tickPts.push(c.x - side[0] * 0.06, c.y - side[1] * 0.06, c.z - side[2] * 0.06);
				tickPts.push(c.x + side[0] * 0.06, c.y + side[1] * 0.06, c.z + side[2] * 0.06);
			}
			const tg = new THREE.BufferGeometry();
			tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tickPts), 3));
			g.add(new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75 })));
			const el = document.createElement('div');
			el.className = 'scene-label scene-axis';
			el.textContent = name;
			el.style.color = color;
			const lbl = new CSS2DObject(el);
			lbl.position.copy(v3(d).multiplyScalar(L + 0.35));
			g.add(lbl);
		}
	}

	// ---------- sizing ----------

	private resize() {
		const w = this.container.clientWidth;
		const h = this.container.clientHeight;
		if (!w || !h) return;
		this.renderer.setSize(w, h);
		this.labels.setSize(w, h);
		this.camera.aspect = w / h;
		this.camera.updateProjectionMatrix();
	}

	// ---------- dragging handles ----------

	private pick(e: PointerEvent): string | null {
		if (this.handles.size === 0) return null;
		const rect = this.renderer.domElement.getBoundingClientRect();
		this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
		this.raycaster.setFromCamera(this.pointer, this.camera);
		let best: { key: string; dist: number } | null = null;
		for (const [key, h] of this.handles) {
			// generous hit radius so handles are easy to grab on touch screens
			const hit = this.raycaster.ray.distanceSqToPoint(h.mesh.position);
			const camDist = this.camera.position.distanceTo(h.mesh.position);
			const tol = (0.022 * camDist) ** 2;
			if (hit < tol && (!best || camDist < best.dist)) best = { key, dist: camDist };
		}
		return best?.key ?? null;
	}

	private onPointerDown = (e: PointerEvent) => {
		if (e.button !== 0) return;
		const key = this.pick(e);
		if (!key) return;
		e.stopPropagation();
		e.preventDefault();
		const h = this.handles.get(key)!;
		const normal = new THREE.Vector3();
		this.camera.getWorldDirection(normal);
		this.dragPlane.setFromNormalAndCoplanarPoint(normal, h.mesh.position);
		this.dragKey = key;
		this.controls.enabled = false;
		this.renderer.domElement.style.cursor = 'grabbing';
		window.addEventListener('pointermove', this.onDragMove);
		window.addEventListener('pointerup', this.onDragEnd);
	};

	private onDragMove = (e: PointerEvent) => {
		if (!this.dragKey) return;
		const rect = this.renderer.domElement.getBoundingClientRect();
		this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
		this.raycaster.setFromCamera(this.pointer, this.camera);
		const p = new THREE.Vector3();
		if (!this.raycaster.ray.intersectPlane(this.dragPlane, p)) return;
		const L = EXTENT;
		const clamp = (x: number) => Math.max(-L, Math.min(L, x));
		this.handles.get(this.dragKey)?.onDrag([clamp(p.x), clamp(p.y), clamp(p.z)]);
	};

	private onDragEnd = () => {
		this.dragKey = null;
		this.controls.enabled = true;
		this.renderer.domElement.style.cursor = '';
		window.removeEventListener('pointermove', this.onDragMove);
		window.removeEventListener('pointerup', this.onDragEnd);
	};

	private onHover = (e: PointerEvent) => {
		if (this.dragKey) return;
		this.renderer.domElement.style.cursor = this.pick(e) ? 'grab' : '';
	};
}
