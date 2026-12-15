import { InjectionToken } from '@angular/core';
import { IRenderer3D } from './renderer-3d.interface';
import { ThreeRenderer3D } from './three-renderer.service';

export type Renderer3DFactory = () => IRenderer3D;

export const RENDERER_3D_FACTORY = new InjectionToken<Renderer3DFactory>('RENDERER_3D_FACTORY', {
  providedIn: 'root',
  factory: (): Renderer3DFactory => () => new ThreeRenderer3D(),
});
