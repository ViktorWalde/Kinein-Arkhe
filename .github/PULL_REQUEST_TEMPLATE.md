## Resumo

<!-- Qual fenômeno, aula, correção ou melhoria estrutural este PR introduz? -->

## Disciplina Arquitetural & Responsabilidades (obrigatório)

- [ ] **Sem God Files:** Nenhum arquivo concentra domínios desconexos ou complexidade excessiva (avaliado por responsabilidades e acoplamento, nunca por contagem bruta de linhas).
- [ ] **Coesão por Tier:**
  - Arquivos especializados/folha (`simulations/`, `renderer/primitives/`, `lessons/`, `shared-ui/`) mantêm foco em **1 responsabilidade**.
  - Arquivos fundamentais/estruturais (`core/`, `physics/`, `bindings/`, `bridge/`, `three-renderer.service.ts`) agrupam de forma coesa **mínimo 2 responsabilidades** relacionadas, sem micro-fragmentação anêmica.
- [ ] **Princípio Aberto/Fechado (OCP):** Novas simulações foram adicionadas apenas em `engine/src/simulations/<id>/` com `ARKHE_REGISTER_SIMULATION`, sem modificar `wasm_bridge.cpp`.
- [ ] **Isolamento de Camadas:** Three.js permanece restrito a `web/src/app/renderer/` e KaTeX a `web/src/app/shared-ui/katex-formula/`.
- [ ] **Recursos & Memória:** RAII estrito no C++ (zero `new`/`delete` manuais) e `dispose()` explícito de recursos GPU/WASM no frontend.

## Verificação Local

- [ ] `./scripts/verify-all.sh` executado e verde localmente.
