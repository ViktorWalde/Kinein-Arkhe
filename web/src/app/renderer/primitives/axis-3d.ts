import * as THREE from 'three';
import { Axis3DOptions, DisposablePrimitive } from '../renderer-3d.interface';

export function createAxis3D(scene: THREE.Scene, options?: Axis3DOptions): DisposablePrimitive {
  const length = options?.length ?? 5;
  const axesHelper = new THREE.AxesHelper(length);
  scene.add(axesHelper);

  return {
    dispose: (): void => {
      scene.remove(axesHelper);
      axesHelper.dispose();
    },
  };
}
