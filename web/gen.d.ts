// The drawing engine is plain JavaScript shared with ../models. These are the parts of it the site uses.
declare module '@/gen/stage.js' {
  import type * as THREE from 'three';
  export type Pose = { t: number[]; turn: number; tilt: number; D: number; s: number; cx: number; cy: number };
  export type Part = { i: number; id: string; label: string; ex: number[]; lo: number[]; hi: number[]; move: { x: number; y: number; z: number }; show: boolean; fill: number; dim: number; hot: number; draw: number };
  export type Pack = { nodes: Record<string, THREE.Mesh>; meta: { parts: Record<string, unknown[]>; glow: number[][] } };
  export const OPENING: { w: number; h: number; at: number[]; turn: number; tilt: number; D: number };
  export const env: Record<string, { value: any }>;
  export function load(from: string | ArrayBuffer): Promise<Pack>;
  export class Plate extends THREE.Group { constructor(p: Pack, job: string, o?: { px?: number; line?: number; fine?: number; only?: string[] }); parts: Record<string, Part>; fade: number; sync(): void; dispose(): void }
  export class Shoal extends THREE.Group { constructor(p: Pack); swim(t: number): void }
  export function ground(): THREE.Mesh; export function water(): THREE.Group; export function halos(l: number[][]): THREE.Mesh; export function caustics(r: THREE.WebGLRenderer): THREE.WebGLRenderTarget;
  export function aim(c: THREE.PerspectiveCamera, p: Pose, W: number, H: number): void;
  export function renderer(c: HTMLCanvasElement, W: number, H: number, dpr: number): THREE.WebGLRenderer;
  export function size(r: THREE.WebGLRenderer, W: number, H: number, dpr: number): void;
  export function waterline(y: number, H: number): void;
  export function spot(c: THREE.Camera, x: number, y: number, z: number, W: number, H: number): [number, number];
  export function hang(o: THREE.Object3D, c: THREE.Camera, p: Pose, x: number, y: number, s: number, roll?: number, tilt?: number): void;
}
declare module '@/gen/ink.js' { export const shared: Record<string, { value: any }>; export function inkPart(n: unknown, o?: object): any; export function setTheme(n: number): void; export function setWaterline(t: number): void; export function setResolution(w: number, h: number, d: number): void }
declare module '@/gen/files.json' { const f: Record<string, string>; export default f }
declare module '@/gen/machines.json' { const m: Record<string, unknown>; export default m }
declare module '@/gen/tongue.json' { const t: Record<string, [string, string, string, string]>; export default t }
declare module '@/gen/stills.json' { const s: Record<string, { src: string; width: number; height: number }>; export default s }
declare module '@/gen/outline.json' { const o: { box: [number, number]; tank: string[]; water: string[] }; export default o }
