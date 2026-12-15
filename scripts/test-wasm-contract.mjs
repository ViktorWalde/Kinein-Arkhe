#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const policy = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'architecture-policy.json'), 'utf8'),
);

const wasmDir = path.join(ROOT_DIR, 'web/public/wasm');
const mjsPath = path.join(wasmDir, 'arkhe_wasm.mjs');
const wasmPath = path.join(wasmDir, 'arkhe_wasm.wasm');

assert.ok(fs.existsSync(mjsPath), `Missing ${mjsPath}. Run ./scripts/build-wasm.sh release first.`);
assert.ok(fs.existsSync(wasmPath), `Missing ${wasmPath}. Run ./scripts/build-wasm.sh release first.`);

// 1. Check WASM binary size budget (catches accidental bloat / debug symbols in release)
const wasmSize = fs.statSync(wasmPath).size;
const maxBytes = policy.wasm.maxReleaseBinaryBytes;
assert.ok(
  wasmSize > 0 && wasmSize <= maxBytes,
  `WASM binary size ${wasmSize} bytes exceeds budget (${maxBytes} bytes).`,
);

// 2. Load compiled ES6 module in Node using instantiateWasm (keeps production ENVIRONMENT=web,worker lean)
const wasmBinary = fs.readFileSync(wasmPath);
const { default: createArkheModule } = await import(pathToFileURL(mjsPath).href);
const mod = await createArkheModule({
  instantiateWasm: (imports, successCallback) => {
    WebAssembly.instantiate(wasmBinary, imports)
      .then((result) => {
        successCallback(result.instance, result.module);
      })
      .catch((error) => {
        throw error;
      });
    return {};
  },
});

assert.ok(mod.HEAPF32 instanceof Float32Array, 'Expected HEAPF32 Float32Array export on WASM module.');

const idList = mod.listSimulationIds();
const ids = [];
try {
  for (let i = 0; i < idList.size(); i++) {
    ids.push(idList.get(i));
  }
} finally {
  idList.delete();
}

assert.ok(
  ids.includes('reference_orbit'),
  `Expected "reference_orbit" in registered WASM simulations (checks LTO retention), got [${ids.join(', ')}].`,
);

// 3. Unknown simulation ID must fail safely without throwing
const invalidHandle = new mod.SimulationHandle('non_existent_simulation_id');
try {
  assert.equal(invalidHandle.isValid(), false, 'Invalid simulation ID should return isValid() === false.');
  assert.equal(invalidHandle.elementCount(), 0);
  assert.equal(invalidHandle.positionPtr(), 0);
} finally {
  invalidHandle.delete();
}

// 4. Valid simulation lifecycle + Zero-Copy read + physical invariant check
const handle = new mod.SimulationHandle('reference_orbit');
try {
  assert.equal(handle.isValid(), true, 'reference_orbit handle must be valid.');
  assert.equal(handle.elementCount(), 1, 'reference_orbit must expose 1 particle.');

  const ptr = handle.positionPtr();
  assert.ok(ptr > 0 && ptr % 4 === 0, `Expected aligned non-null positionPtr, got ${ptr}.`);

  const readPos = () => {
    const offset = handle.positionPtr() / Float32Array.BYTES_PER_ELEMENT;
    const view = mod.HEAPF32.subarray(offset, offset + 3);
    return [view[0], view[1], view[2]];
  };

  // Set known parameters: R = 3.0, omega = 2.0, elevation y = 1.5
  handle.setParam(0, 3.0);
  handle.setParam(1, 2.0);
  handle.setParam(2, 1.5);

  const [x0, y0, z0] = readPos();
  assert.ok(Math.abs(x0 - 3.0) < 1e-4, `Expected initial x=3.0, got ${x0}`);
  assert.ok(Math.abs(y0 - 1.5) < 1e-4, `Expected initial y=1.5, got ${y0}`);
  assert.ok(Math.abs(z0 - 0.0) < 1e-4, `Expected initial z=0.0, got ${z0}`);

  // Advance by 0.25s -> fixed timestep steps should move particle along circle of radius 3.0
  const steps = handle.advance(0.25);
  assert.ok(steps > 0, `Expected fixed timestep to execute > 0 steps, got ${steps}`);

  const [x1, y1, z1] = readPos();
  const radius = Math.hypot(x1, z1);
  assert.ok(Math.abs(radius - 3.0) < 1e-3, `Orbit radius invariant broken: expected 3.0, got ${radius}`);
  assert.ok(Math.abs(y1 - 1.5) < 1e-4, `Elevation invariant broken: expected 1.5, got ${y1}`);
  assert.ok(Math.abs(z1) > 0.1, `Expected particle to have moved in Z, got ${z1}`);

  // Reset returns to angle 0 cleanly
  handle.reset();
  const [xr, yr, zr] = readPos();
  assert.ok(Math.abs(xr - 3.0) < 1e-4 && Math.abs(yr - 1.5) < 1e-4 && Math.abs(zr) < 1e-4);
} finally {
  handle.delete();
}

console.log(
  `WASM contract test passed: arkhe_wasm.wasm (${(wasmSize / 1024).toFixed(1)} KB / budget ${(maxBytes / 1024).toFixed(0)} KB), ` +
    `simulations=[${ids.join(', ')}], Zero-Copy HEAPF32 & physics invariants OK.`,
);
