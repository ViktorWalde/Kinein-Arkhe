# Arquitetura Modular — Kinein Arkhe

Este documento define a arquitetura de software do Kinein Arkhe, projetada para evoluir do Ensino Fundamental até simulações pesadas de Ensino Superior sem reescrever o núcleo.

## 1. Princípio Aberto/Fechado (OCP)

> **Aberto para extensão, fechado para modificação.**

Adicionar uma nova aula, um novo fenômeno físico ou uma nova primitiva visual exige apenas a criação de novos arquivos isolados:

- **Nova simulação C++:** criar uma pasta em `engine/src/simulations/<id>/`, implementar `arkhe::ISimulation`, registrar via `ARKHE_REGISTER_SIMULATION` e incluir em `engine/src/simulations/CMakeLists.txt`. Nenhuma alteração em `arkhe_core` ou em `wasm_bridge.cpp`.
- **Nova aula Web:** criar uma pasta em `web/src/app/lessons/<slug>/`, declarar o `LessonConfig` e registrar a rota lazy-loaded em `lesson-registry.ts`.

## 2. Separação em 3 Camadas Rígidas

### Camada 1: Core & Simulações (`engine/` — C++23 + WASM)

- **Responsabilidade:** Matemática, física, integração numérica determinística e estado do mundo.
- **Isolamento:** Zero dependência de navegador, DOM, Angular ou Three.js. Compilável nativamente para rodar testes Catch2 + ASan/UBSan em milissegundos.
- **Contrato `ISimulation`:** Interface única em `engine/include/arkhe/interfaces/i_simulation.hpp`, instanciada por ID via `SimulationRegistry`.
- **Comunicação Zero-Copy:** Vetores contíguos (`std::vector<float>`) expostos via ponteiro bruto (`const float* positionData()`) e contagem de elementos (`size_t elementCount()`). O frontend lê diretamente da memória linear do WASM via `Float32Array`.

### Camada 2: Ponte (`web/src/app/bridge/` — WASM Bridge)

- **Responsabilidade:** Carregar `arkhe_wasm.mjs`/`.wasm`, gerenciar o ciclo de vida (`delete()`) das instâncias C++ e fornecer visões `Float32Array` seguras com revalidação automática caso `HEAPF32.buffer` seja redimensionado (`ALLOW_MEMORY_GROWTH`).

### Camada 3: Renderização 3D e Interface (`web/src/app/renderer/`, `shared-ui/`, `lessons/`)

- **Desacoplamento via `IRenderer3D`:** Three.js fica confinado em `web/src/app/renderer/`. As aulas consomem primitivas didáticas (`Axis3D`, `VectorArrow3D`, `TrajectoryTrail`, `GridPlane`) e a interface `IRenderer3D`, preservando mobilidade futura para WebGPU.
- **HUD Declarativo:** Cada aula declara um `LessonConfig` com sliders, telemetria e equações KaTeX; o `SimulationHudComponent` gera a interface reativa com Angular Signals.
- **Limpeza de GPU:** Toda cena implementa `dispose()` explícito de geometrias, materiais, texturas e controles ao destruir a rota.
