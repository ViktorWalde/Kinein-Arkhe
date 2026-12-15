import { describe, expect, it } from 'vitest';
import { ZeroCopyPositionView } from './zero-copy-buffer';

describe('ZeroCopyPositionView', () => {
  it('reuses the Float32Array view when buffer and pointer are unchanged', () => {
    const heap = new Float32Array([0, 0, 1.5, 2.5, 3.5, 0]);
    const fakeModule = { HEAPF32: heap };
    const viewHelper = new ZeroCopyPositionView();

    const byteOffset = 2 * Float32Array.BYTES_PER_ELEMENT;
    const viewA = viewHelper.getView(fakeModule, byteOffset, 1);
    const viewB = viewHelper.getView(fakeModule, byteOffset, 1);

    expect(viewA).toBe(viewB);
    expect(Array.from(viewA)).toEqual([1.5, 2.5, 3.5]);
  });

  it('revalidates the Float32Array view when WASM linear memory grows', () => {
    const initialHeap = new Float32Array([0, 1, 2, 3]);
    const fakeModule = { HEAPF32: initialHeap };
    const viewHelper = new ZeroCopyPositionView();
    const byteOffset = Float32Array.BYTES_PER_ELEMENT;

    const viewBeforeGrowth = viewHelper.getView(fakeModule, byteOffset, 1);
    expect(Array.from(viewBeforeGrowth)).toEqual([1, 2, 3]);

    // Simulate WASM memory growth replacing HEAPF32 with a new backing ArrayBuffer
    fakeModule.HEAPF32 = new Float32Array([0, 10, 20, 30, 40, 50, 60]);
    const viewAfterGrowth = viewHelper.getView(fakeModule, byteOffset, 1);

    expect(viewAfterGrowth).not.toBe(viewBeforeGrowth);
    expect(Array.from(viewAfterGrowth)).toEqual([10, 20, 30]);
  });

  it('returns an empty view for null, negative, or misaligned pointers', () => {
    const fakeModule = { HEAPF32: new Float32Array([1, 2, 3, 4, 5, 6]) };
    const viewHelper = new ZeroCopyPositionView();

    expect(viewHelper.getView(fakeModule, 0, 1).length).toBe(0);
    expect(viewHelper.getView(fakeModule, -4, 1).length).toBe(0);
    expect(viewHelper.getView(fakeModule, 2, 1).length).toBe(0);
    expect(viewHelper.getView(fakeModule, 4, 0).length).toBe(0);
  });
});
