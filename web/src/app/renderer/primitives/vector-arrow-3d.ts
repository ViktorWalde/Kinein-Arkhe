import * as THREE from 'three';
import { Vec3Tuple, VectorArrow3DHandle, VectorArrow3DOptions } from '../renderer-3d.interface';

export function createVectorArrow3D(
  scene: THREE.Scene,
  options: VectorArrow3DOptions,
): VectorArrow3DHandle {
  const origin = options.origin ?? [0, 0, 0];
  const dir = new THREE.Vector3(options.direction[0], options.direction[1], options.direction[2]);
  if (dir.lengthSq() > 1e-8) {
    dir.normalize();
  } else {
    dir.set(1, 0, 0);
  }
  const originVec = new THREE.Vector3(origin[0], origin[1], origin[2]);
  const color = options.color ?? 0x38bdf8;

  const arrow = new THREE.ArrowHelper(dir, originVec, options.length, color);
  scene.add(arrow);

  return {
    update: (newOrigin: Vec3Tuple, newDirection: Vec3Tuple, newLength: number): void => {
      arrow.position.set(newOrigin[0], newOrigin[1], newOrigin[2]);
      const nextDir = new THREE.Vector3(newDirection[0], newDirection[1], newDirection[2]);
      if (nextDir.lengthSq() > 1e-8) {
        arrow.setDirection(nextDir.normalize());
      }
      arrow.setLength(Math.max(newLength, 1e-4));
    },
    dispose: (): void => {
      scene.remove(arrow);
      arrow.dispose();
    },
  };
}
