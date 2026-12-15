import * as THREE from 'three';
import { ParticleCloudHandle, ParticleCloudOptions } from '../renderer-3d.interface';

export function createParticleCloud(
  scene: THREE.Scene,
  options: ParticleCloudOptions,
): ParticleCloudHandle {
  const geometry = new THREE.SphereGeometry(options.radius ?? 0.18, 24, 24);
  const material = new THREE.MeshStandardMaterial({
    color: options.color ?? 0x38bdf8,
    roughness: 0.35,
    metalness: 0.15,
  });

  const mesh = new THREE.InstancedMesh(geometry, material, options.maxCount);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.count = 0;
  scene.add(mesh);

  const tempMatrix = new THREE.Matrix4();

  return {
    syncPositions: (positions: Float32Array, count: number): void => {
      const clamped = Math.min(count, options.maxCount);
      mesh.count = clamped;
      for (let i = 0; i < clamped; i++) {
        const offset = i * 3;
        const x = positions[offset] ?? 0;
        const y = positions[offset + 1] ?? 0;
        const z = positions[offset + 2] ?? 0;
        tempMatrix.makeTranslation(x, y, z);
        mesh.setMatrixAt(i, tempMatrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose: (): void => {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
