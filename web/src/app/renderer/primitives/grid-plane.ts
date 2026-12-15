import * as THREE from 'three';
import { DisposablePrimitive, GridPlaneOptions } from '../renderer-3d.interface';

export function createGridPlane(
  scene: THREE.Scene,
  options?: GridPlaneOptions,
): DisposablePrimitive {
  const size = options?.size ?? 12;
  const divisions = options?.divisions ?? 12;
  const colorCenterLine = options?.colorCenterLine ?? 0x4b5563;
  const colorGrid = options?.colorGrid ?? 0x1f2937;

  const grid = new THREE.GridHelper(size, divisions, colorCenterLine, colorGrid);
  scene.add(grid);

  return {
    dispose: (): void => {
      scene.remove(grid);
      grid.dispose();
    },
  };
}
