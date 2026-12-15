# Kinein Arkhe

> *"Do movimento à origem; da intuição à equação."*

Engine de simulação matemática/física open source em **C++23 (WebAssembly)** e plataforma web interativa em **Angular + TypeScript + Three.js**, criada como a "lousa viva" do canal **Vis Kinein**.

## Arquitetura do Monorepo

```text
kinein-arkhe/
├── docs/                       # Visão, Arquitetura e Padrões de Engenharia
├── engine/                     # Camada 1: Núcleo C++23 puro (CMake + Emscripten)
│   ├── cmake/                  # Flags de compilação, sanitizers e Emscripten
│   ├── include/arkhe/
│   │   ├── core/               # Matemática pura (Vec3, Mat4, FixedTimestep, Result)
│   │   ├── interfaces/         # Contratos (ISimulation, IForceField, SimulationRegistry)
│   │   └── physics/            # Módulos físicos reutilizáveis (RigidBody, ...)
│   ├── src/
│   │   ├── core/               # Implementações do núcleo
│   │   ├── simulations/        # 1 pasta isolada por fenômeno/aula (plug-and-play OCP)
│   │   └── bindings/           # Ponte Embind (WASM <-> JS Zero-Copy)
│   └── tests/                  # Testes unitários nativos (Catch2 + ASan/UBSan)
├── web/                        # Camadas 2 & 3: Angular (Zoneless/Signals) + Three.js
│   └── src/app/
│       ├── bridge/             # Loader .wasm e leitura Zero-Copy via Float32Array
│       ├── renderer/           # IRenderer3D + implementação isolada em Three.js
│       ├── shared-ui/          # HUD declarativo (LessonConfig), sliders, KaTeX
│       └── lessons/            # 1 rota lazy-loaded por vídeo/aula
├── scripts/                    # Automação de build local e formatação
└── .github/workflows/          # CI (Native ASan/UBSan, WASM, Web) e Deploy Pages
```

## Quickstart

### Pré-requisitos

- **Engine Nativa:** CMake ≥ 3.28, Ninja, Clang (suporte a C++23), `clang-format`, `clang-tidy`
- **Engine WASM:** [Emscripten SDK (`emsdk`)](https://emscripten.org/) com `EMSDK` exportado no ambiente
- **Web:** Node.js ≥ 22 e npm

### 1. Engine Nativa (Debug + ASan/UBSan + Catch2)

No CLion, os presets em `CMakePresets.json` (`native-debug`, `native-release`, `wasm-debug`, `wasm-release`) são detectados automaticamente. Via terminal:

```bash
cmake --preset native-debug
cmake --build --preset native-debug
ctest --preset native-debug --output-on-failure
```

### 2. Engine WebAssembly (Emscripten + SIMD128)

```bash
./scripts/build-wasm.sh release
```

O script compila o módulo `arkhe_wasm` e copia `arkhe_wasm.mjs` e `arkhe_wasm.wasm` para `web/public/wasm/`.

### 3. Plataforma Web (Angular + Three.js)

```bash
cd web
npm install
npm start
```

### 4. Qualidade e Formatação

```bash
./scripts/check-format.sh
cd web && npm run lint && npm test
```

## Documentação

- [Visão e Filosofia Pedagógica](docs/VISION.md)
- [Arquitetura Modular e OCP](docs/ARCHITECTURE.md)
- [Padrões de Engenharia e Ferramentas](docs/ENGINEERING.md)
