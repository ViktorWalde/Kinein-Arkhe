export type Vec3Tuple = readonly [number, number, number];

export interface CameraConfig {
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
  readonly fov?: number;
}

export interface Axis3DOptions {
  readonly length?: number;
}

export interface GridPlaneOptions {
  readonly size?: number;
  readonly divisions?: number;
  readonly colorCenterLine?: number;
  readonly colorGrid?: number;
}

export interface VectorArrow3DOptions {
  readonly origin?: Vec3Tuple;
  readonly direction: Vec3Tuple;
  readonly length: number;
  readonly color?: number;
}

export interface TrajectoryTrailOptions {
  readonly maxPoints?: number;
  readonly color?: number;
}

export interface ParticleCloudOptions {
  readonly maxCount: number;
  readonly radius?: number;
  readonly color?: number;
}

export interface DisposablePrimitive {
  dispose(): void;
}

export interface VectorArrow3DHandle extends DisposablePrimitive {
  update(origin: Vec3Tuple, direction: Vec3Tuple, length: number): void;
}

export interface TrajectoryTrailHandle extends DisposablePrimitive {
  pushPoint(x: number, y: number, z: number): void;
  clear(): void;
}

export interface ParticleCloudHandle extends DisposablePrimitive {
  syncPositions(positions: Float32Array, count: number): void;
}

export type FrameCallback = (deltaSeconds: number) => void;

/**
 * Graphic backend abstraction (Three.js today, WebGPU-ready tomorrow).
 * Lessons talk exclusively to IRenderer3D and didactic primitives.
 */
export interface IRenderer3D {
  mount(container: HTMLElement, cameraConfig?: CameraConfig): void;
  startLoop(onFrame: FrameCallback): void;
  stopLoop(): void;

  addAxis3D(options?: Axis3DOptions): DisposablePrimitive;
  addGridPlane(options?: GridPlaneOptions): DisposablePrimitive;
  addVectorArrow3D(options: VectorArrow3DOptions): VectorArrow3DHandle;
  addTrajectoryTrail(options?: TrajectoryTrailOptions): TrajectoryTrailHandle;
  addParticleCloud(options: ParticleCloudOptions): ParticleCloudHandle;

  dispose(): void;
}
