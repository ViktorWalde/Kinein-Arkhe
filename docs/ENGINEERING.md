# Padrões de Engenharia, Disciplina e CI — Kinein Arkhe

## 1. Disciplina por Responsabilidade (Anti-God-File e Anti-Fragmentação)

No Kinein Arkhe, arquivos **nunca** são avaliados por contagem arbitrária de linhas (`max-lines` é proibido). A qualidade estrutural é medida por **responsabilidades coesas, complexidade lógica e fronteiras de camada**, configuradas em `scripts/architecture-policy.json` e verificadas automaticamente por `scripts/check-architecture.mjs`:

| Tier | Onde se aplica | Piso de responsabilidades | Teto anti-God-File |
| :--- | :--- | :--- | :--- |
| **Especializado / Folha** (`specialized`) | `engine/src/simulations/*`, `web/src/app/renderer/primitives/*`, `web/src/app/lessons/*`, `web/src/app/shared-ui/*`, `app.ts`, `main.ts` | **Mínimo 1** responsabilidade bem delimitada | Máx. 1 classe concreta, máx. 8 métodos públicos, máx. 4 `inject()`, máx. 3 domínios internos |
| **Fundamental / Estrutural** (`fundamental`) | `engine/include/arkhe/core/*`, `physics/*`, `simulation_registry.hpp`, `engine/src/core/*`, `bindings/*`, `web/src/app/bridge/*`, `three-renderer.service.ts` | **Mínimo 2** responsabilidades coesas (evita hiper-fragmentação em micro-arquivos anêmicos no núcleo) | Máx. 2 classes concretas, máx. 12 métodos públicos, máx. 4 `inject()`, máx. 3 domínios internos |
| **Contrato** (`contract`) | `engine/include/arkhe/interfaces/i_*.hpp`, `*.interface.ts`, `*.types.ts`, `*.model.ts`, `*.token.ts`, `lesson-registry.ts`, `app.routes.ts` | **Mínimo 1** contrato declarativo | Sem lógica de domínio acoplada |

### Fronteiras de Camada Verificadas Mecanicamente
- **C++23 (`engine/`):**
  - `core/` não depende de `interfaces/`, `physics/`, `simulations/`, `bindings/` nem `<emscripten/*>`.
  - `simulations/<A>/` nunca inclui `simulations/<B>/` nem `bindings/` (plugins isolados).
  - `bindings/` (`wasm_bridge.cpp`) **nunca** inclui simulações concretas (prova mecânica de OCP).
  - Zero `new`/`delete` manuais (RAII estrito), zero `std::cout`/`printf` (engine headless pura) e zero ciclos de `#include`.
- **TypeScript / Angular (`web/`):**
  - `three` e `three/*` restritos exclusivamente a `web/src/app/renderer/**`.
  - `katex` restrito exclusivamente a `web/src/app/shared-ui/katex-formula/**`.
  - `lessons/` consomem apenas `IRenderer3D` + `RENDERER_3D_FACTORY`, nunca `ThreeRenderer3D` ou `renderer/primitives/*`, e uma aula nunca importa outra aula.
  - `bridge/`, `renderer/` e `shared-ui/` não possuem dependências cruzadas nem ciclos de `import`.
  - **Contrato Cross-Layer:** todo `simulationId` declarado em uma aula TypeScript precisa estar registrado via `ARKHE_REGISTER_SIMULATION` no C++.

## 2. Engine C++23

- **Padrão oficial:** `C++23` (`CMAKE_CXX_STANDARD 23`, `CMAKE_CXX_EXTENSIONS OFF`), preparado para migração futura ao C++26.
- **RAII estrito:** Proibido `new`/`delete` manuais; usar pilha, `std::vector`, `std::unique_ptr`, `std::span` e `std::mdspan`.
- **Erros sem exceções:** `arkhe_core` e simulações compilam com `-fno-exceptions` e reportam falhas via `arkhe::Result<T>` (`std::expected<T, Error>`).
- **Segurança de compilação:** `-Wall -Wextra -Wpedantic -Werror -Wshadow -Wconversion -Wsign-conversion -Wnon-virtual-dtor`.
- **Complexidade (sem limite de linhas):** `clang-tidy` limita complexidade cognitiva (`<= 20`), ramificações (`<= 15`), aninhamento (`<= 4`) e parâmetros (`<= 6`), com `LineThreshold = -1`.
- **Hardening da STL em Debug:** `_LIBCPP_HARDENING_MODE=_LIBCPP_HARDENING_MODE_EXTENSIVE` (libc++/Emscripten) e `_GLIBCXX_ASSERTIONS` (libstdc++).
- **WASM SIMD:** `-msimd128` habilitado nos presets WASM.
- **Análise dinâmica:** AddressSanitizer (`-fsanitize=address`) e UndefinedBehaviorSanitizer (`-fsanitize=undefined`) nos builds nativos com Catch2.

## 3. Web (Angular + TypeScript + Three.js)

- **TypeScript estrito:** `strict`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`.
- **Angular moderno:** Standalone components, `ChangeDetectionStrategy.OnPush` obrigatório via lint, lazy loading por aula, Signals e modo **Zoneless**.
- **Complexidade e fronteiras no ESLint:** `complexity <= 12`, `max-depth <= 4`, `max-params <= 5`, `max-classes-per-file` (1 em especializados, 2 em fundamentais), e `no-restricted-imports` por camada (sem `max-lines`).

## 4. Camadas Efetivas de CI e Hooks Locais

### Hooks Locais (zero dependências extras)
Execute `./scripts/install-hooks.sh` para ativar `.githooks/`:
- **`pre-commit`:** auditoria arquitetural (`check-architecture.mjs`), `clang-format`, Prettier e ESLint.
- **`pre-push`:** executa `./scripts/verify-all.sh --quick-wasm`.

### Pipeline GitHub Actions (`.github/workflows/ci.yml`)
1. **Layer 1 (`discipline`):** auditoria arquitetural/responsabilidades, `clang-format`, Prettier e ESLint (fail-fast).
2. **Layer 2a (`engine-native-debug`):** Clang + Ninja + ASan/UBSan + Catch2 + `clang-tidy --warnings-as-errors='*'`.
3. **Layer 2b (`engine-native-release`):** build otimizado `-O3` + Catch2 (detecta bugs mascarados em Debug).
4. **Layer 3 (`engine-wasm`):** Emscripten + SIMD128 + **teste real de contrato WASM em Node** (`scripts/test-wasm-contract.mjs`, validando Embind, retenção de registro sob LTO, leitura Zero-Copy via `HEAPF32`, invariantes físicos e orçamento de tamanho do `.wasm`).
5. **Layer 4 (`web-verify`):** Vitest + build de produção Angular usando os artefatos WASM recém-compilados.
6. **Aggregator (`CI Gate`):** check único para Branch Protection no GitHub.
