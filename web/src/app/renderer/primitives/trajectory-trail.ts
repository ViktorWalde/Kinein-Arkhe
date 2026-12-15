import * as THREE from 'three';
import { TrajectoryTrailHandle, TrajectoryTrailOptions } from '../renderer-3d.interface';

export function createTrajectoryTrail(
  scene: THREE.Scene,
  options?: TrajectoryTrailOptions,
): TrajectoryTrailHandle {
  const maxPoints = options?.maxPoints ?? 512;
  const color = options?.color ?? 0xf59e0b;

  const positions = new Float32Array(maxPoints * 3);
  const geometry = new THREE.BufferGeometry();
  const attribute = new THREE.BufferAttribute(positions, 3);
  geometry.setAttribute('position', attribute);
  geometry.setDrawRange(0, 0);

  const material = new THREE.LineBasicMaterial({ color });
  const line = new THREE.Line(geometry, material);
  line.frustumCulled = false;
  scene.add(line);

  let pointCount = 0;

  return {
    pushPoint: (x: number, y: number, z: number): void => {
      if (pointCount >= maxPoints) {
        positions.copyWithin(0, 3);
        pointCount = maxPoints - 1;
      }

      const baseIndex = pointCount * 3;
      positions[baseIndex] = x;
      positions[baseIndex + 1] = y;
      positions[baseIndex + 2] = z;
      pointCount += 1;

      geometry.setDrawRange(0, pointCount);
      attribute.needsUpdate = true;
    },
    clear: (): void => {
      pointCount = 0;
      geometry.setDrawRange(0, 0);
    },
    dispose: (): void => {
      scene.remove(line);
      geometry.dispose();
      material.dispose();
    },
  };
}
