import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Axis3DOptions,
  CameraConfig,
  DisposablePrimitive,
  FrameCallback,
  GridPlaneOptions,
  IRenderer3D,
  ParticleCloudHandle,
  ParticleCloudOptions,
  TrajectoryTrailHandle,
  TrajectoryTrailOptions,
  VectorArrow3DHandle,
  VectorArrow3DOptions,
} from './renderer-3d.interface';
import { createAxis3D } from './primitives/axis-3d';
import { createGridPlane } from './primitives/grid-plane';
import { createParticleCloud } from './primitives/particle-cloud';
import { createTrajectoryTrail } from './primitives/trajectory-trail';
import { createVectorArrow3D } from './primitives/vector-arrow-3d';

/**
 * Isolated Three.js implementation behind IRenderer3D.
 * Instantiated per lesson canvas so each route owns and disposes its GPU resources cleanly.
 */
export class ThreeRenderer3D implements IRenderer3D {
  private readonly scene = new THREE.Scene();
  private readonly primitives = new Set<DisposablePrimitive>();
  private readonly lights: THREE.Light[] = [];

  private camera: THREE.PerspectiveCamera | null = null;
  private renderer: THREE.WebGLRenderer | null = null;
  private controls: OrbitControls | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private container: HTMLElement | null = null;

  private rafId: number | null = null;
  private lastTimestampMs = 0;

  public mount(container: HTMLElement, cameraConfig?: CameraConfig): void {
    this.container = container;
    this.scene.background = new THREE.Color(0x0b1120);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const fov = cameraConfig?.fov ?? 50;
    const position = cameraConfig?.position ?? [5, 4, 6];
    const target = cameraConfig?.target ?? [0, 0, 0];

    this.camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 500);
    this.camera.position.set(position[0], position[1], position[2]);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.target.set(target[0], target[1], target[2]);
    this.controls.update();

    this.setupDefaultLighting();

    this.resizeObserver = new ResizeObserver(() => {
      this.handleResize();
    });
    this.resizeObserver.observe(container);
  }

  public startLoop(onFrame: FrameCallback): void {
    if (this.rafId !== null) {
      return;
    }

    this.lastTimestampMs = performance.now();

    const tick = (nowMs: number): void => {
      this.rafId = requestAnimationFrame(tick);
      const deltaSeconds = Math.min((nowMs - this.lastTimestampMs) / 1000, 0.1);
      this.lastTimestampMs = nowMs;

      onFrame(deltaSeconds);

      this.controls?.update();
      if (this.renderer !== null && this.camera !== null) {
        this.renderer.render(this.scene, this.camera);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public addAxis3D(options?: Axis3DOptions): DisposablePrimitive {
    return this.trackPrimitive(createAxis3D(this.scene, options));
  }

  public addGridPlane(options?: GridPlaneOptions): DisposablePrimitive {
    return this.trackPrimitive(createGridPlane(this.scene, options));
  }

  public addVectorArrow3D(options: VectorArrow3DOptions): VectorArrow3DHandle {
    return this.trackPrimitive(createVectorArrow3D(this.scene, options));
  }

  public addTrajectoryTrail(options?: TrajectoryTrailOptions): TrajectoryTrailHandle {
    return this.trackPrimitive(createTrajectoryTrail(this.scene, options));
  }

  public addParticleCloud(options: ParticleCloudOptions): ParticleCloudHandle {
    return this.trackPrimitive(createParticleCloud(this.scene, options));
  }

  public dispose(): void {
    this.stopLoop();

    for (const primitive of [...this.primitives]) {
      primitive.dispose();
    }
    this.primitives.clear();

    for (const light of this.lights) {
      this.scene.remove(light);
      light.dispose();
    }
    this.lights.length = 0;
    this.scene.clear();

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.controls?.dispose();
    this.controls = null;

    if (this.renderer !== null) {
      this.renderer.domElement.remove();
      this.renderer.dispose();
      this.renderer = null;
    }

    this.camera = null;
    this.container = null;
  }

  private trackPrimitive<T extends DisposablePrimitive>(primitive: T): T {
    let disposed = false;
    const originalDispose = primitive.dispose.bind(primitive);

    const tracked: T = {
      ...primitive,
      dispose: (): void => {
        if (disposed) {
          return;
        }
        disposed = true;
        this.primitives.delete(tracked);
        originalDispose();
      },
    };

    this.primitives.add(tracked);
    return tracked;
  }

  private setupDefaultLighting(): void {
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(6, 10, 6);
    keyLight.castShadow = true;

    this.lights.push(ambient, keyLight);
    this.scene.add(ambient);
    this.scene.add(keyLight);
  }

  private handleResize(): void {
    if (this.container === null || this.camera === null || this.renderer === null) {
      return;
    }
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
}
