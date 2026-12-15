import { Injectable } from '@angular/core';
import { ArkheWasmModule, CreateArkheModuleFn, WasmSimulationHandle } from './wasm-module.types';
import { ZeroCopyPositionView } from './zero-copy-buffer';

export interface ManagedSimulation {
  readonly id: string;
  advance(frameDt: number): number;
  stepFixed(dt: number): void;
  reset(): void;
  setParam(paramId: number, value: number): void;
  readPositions(): Float32Array;
  elementCount(): number;
  dispose(): void;
}

@Injectable({ providedIn: 'root' })
export class WasmBridgeService {
  private modulePromise: Promise<ArkheWasmModule> | null = null;

  public loadModule(basePath = 'wasm'): Promise<ArkheWasmModule> {
    if (this.modulePromise !== null) {
      return this.modulePromise;
    }

    const normalizedBase = basePath.endsWith('/') ? basePath : `${basePath}/`;
    const baseUrl = new URL(normalizedBase, document.baseURI);
    const moduleUrl = new URL('arkhe_wasm.mjs', baseUrl).href;

    const loadingPromise = (
      import(/* @vite-ignore */ moduleUrl) as Promise<{ default: CreateArkheModuleFn }>
    )
      .then((imported) =>
        imported.default({
          locateFile: (fileName: string) => new URL(fileName, baseUrl).href,
        }),
      )
      .catch((error: unknown) => {
        this.modulePromise = null;
        throw error;
      });

    this.modulePromise = loadingPromise;
    return loadingPromise;
  }

  public async listSimulationIds(): Promise<string[]> {
    const mod = await this.loadModule();
    const list = mod.listSimulationIds();
    const result: string[] = [];
    try {
      const count = list.size();
      for (let i = 0; i < count; i++) {
        result.push(list.get(i));
      }
    } finally {
      list.delete();
    }
    return result;
  }

  public async createSimulation(simulationId: string): Promise<ManagedSimulation> {
    const mod = await this.loadModule();
    const handle: WasmSimulationHandle = new mod.SimulationHandle(simulationId);

    if (!handle.isValid()) {
      handle.delete();
      throw new Error(`Simulation "${simulationId}" is not registered in the WASM engine.`);
    }

    const positionView = new ZeroCopyPositionView();
    let disposed = false;

    const assertActive = (): void => {
      if (disposed) {
        throw new Error(`Simulation "${simulationId}" has already been disposed.`);
      }
    };

    return {
      id: simulationId,
      advance: (frameDt: number): number => {
        assertActive();
        return handle.advance(frameDt);
      },
      stepFixed: (dt: number): void => {
        assertActive();
        handle.stepFixed(dt);
      },
      reset: (): void => {
        assertActive();
        handle.reset();
      },
      setParam: (paramId: number, value: number): void => {
        assertActive();
        handle.setParam(paramId, value);
      },
      readPositions: (): Float32Array => {
        assertActive();
        return positionView.getView(mod, handle.positionPtr(), handle.elementCount());
      },
      elementCount: (): number => {
        assertActive();
        return handle.elementCount();
      },
      dispose: (): void => {
        if (!disposed) {
          disposed = true;
          positionView.invalidate();
          handle.delete();
        }
      },
    };
  }
}
