export interface EmbindStringList {
  size(): number;
  get(index: number): string;
  delete(): void;
}

export interface WasmSimulationHandle {
  isValid(): boolean;
  reset(): void;
  advance(frameDt: number): number;
  stepFixed(dt: number): void;
  setParam(paramId: number, value: number): void;
  positionPtr(): number;
  elementCount(): number;
  delete(): void;
}

export interface ArkheWasmModule {
  readonly HEAPF32: Float32Array;
  listSimulationIds(): EmbindStringList;
  SimulationHandle: new (simulationId: string) => WasmSimulationHandle;
}

export type CreateArkheModuleFn = (options?: {
  locateFile?: (path: string) => string;
}) => Promise<ArkheWasmModule>;
