import { ArkheWasmModule } from './wasm-module.types';

const FLOATS_PER_VEC3 = 3;
const BYTES_PER_FLOAT32 = Float32Array.BYTES_PER_ELEMENT;

/**
 * Maintains a safe Zero-Copy Float32Array view into WASM linear memory.
 * Automatically revalidates the view whenever WASM memory grows (HEAPF32.buffer changes)
 * or when the underlying C++ vector reallocates to a new pointer/element count.
 */
export class ZeroCopyPositionView {
  private cachedBuffer: ArrayBufferLike | null = null;
  private cachedPtr = 0;
  private cachedFloatCount = 0;
  private cachedView: Float32Array = new Float32Array(0);

  public getView(
    module: Pick<ArkheWasmModule, 'HEAPF32'>,
    bytePtr: number,
    elementCount: number,
  ): Float32Array {
    if (bytePtr <= 0 || elementCount <= 0 || bytePtr % BYTES_PER_FLOAT32 !== 0) {
      return new Float32Array(0);
    }

    const floatCount = elementCount * FLOATS_PER_VEC3;
    const currentBuffer = module.HEAPF32.buffer;

    const needsRevalidation =
      this.cachedBuffer !== currentBuffer ||
      this.cachedPtr !== bytePtr ||
      this.cachedFloatCount !== floatCount;

    if (needsRevalidation) {
      const floatOffset = bytePtr / BYTES_PER_FLOAT32;
      this.cachedView = module.HEAPF32.subarray(floatOffset, floatOffset + floatCount);
      this.cachedBuffer = currentBuffer;
      this.cachedPtr = bytePtr;
      this.cachedFloatCount = floatCount;
    }

    return this.cachedView;
  }

  public invalidate(): void {
    this.cachedBuffer = null;
    this.cachedPtr = 0;
    this.cachedFloatCount = 0;
    this.cachedView = new Float32Array(0);
  }
}
