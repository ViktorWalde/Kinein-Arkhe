#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const require = createRequire(import.meta.url);
const ts = require(path.join(ROOT_DIR, 'web/node_modules/typescript'));

const policy = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'architecture-policy.json'), 'utf8'),
);

/** @type {Array<{category: string, file: string, message: string}>} */
const violations = [];
/** @type {Array<{file: string, tier: string, responsibilities: number, classes: number, domains: number}>} */
const report = [];

function addViolation(category, file, message) {
  violations.push({
    category,
    file: path.relative(ROOT_DIR, file),
    message,
  });
}

function walkFiles(dir, predicate) {
  const results = [];
  if (!fs.existsSync(dir)) {
    return results;
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, predicate));
    } else if (predicate(full)) {
      results.push(full);
    }
  }
  return results.sort();
}

function stripCppCommentsAndStrings(source) {
  let out = '';
  let i = 0;
  const len = source.length;
  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && source[i] !== '\n') {
        i += 1;
      }
      out += '\n';
    } else if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        out += source[i] === '\n' ? '\n' : ' ';
        i += 1;
      }
      i += 2;
    } else if (ch === '"' || ch === "'") {
      const quote = ch;
      out += quote;
      i += 1;
      while (i < len && source[i] !== quote) {
        if (source[i] === '\\' && i + 1 < len) {
          i += 2;
        } else {
          i += 1;
        }
      }
      out += quote;
      i += 1;
    } else {
      out += ch;
      i += 1;
    }
  }
  return out;
}

function classifyCppLayer(relPath) {
  if (relPath.startsWith('engine/include/arkhe/core/') || relPath.startsWith('engine/src/core/')) {
    return 'core';
  }
  if (relPath.startsWith('engine/include/arkhe/interfaces/')) {
    return 'interfaces';
  }
  if (relPath.startsWith('engine/include/arkhe/physics/') || relPath.startsWith('engine/src/physics/')) {
    return 'physics';
  }
  if (relPath.startsWith('engine/src/simulations/')) {
    const parts = relPath.split('/');
    return `simulations:${parts[3] ?? 'unknown'}`;
  }
  if (relPath.startsWith('engine/src/bindings/')) {
    return 'bindings';
  }
  return 'other';
}

function classifyCppTier(relPath) {
  if (
    relPath.startsWith('engine/include/arkhe/interfaces/') &&
    path.basename(relPath).startsWith('i_')
  ) {
    return 'contract';
  }
  if (relPath.startsWith('engine/src/simulations/')) {
    return 'specialized';
  }
  if (
    relPath.startsWith('engine/include/arkhe/core/') ||
    relPath.startsWith('engine/include/arkhe/physics/') ||
    relPath.startsWith('engine/include/arkhe/interfaces/') ||
    relPath.startsWith('engine/src/core/') ||
    relPath.startsWith('engine/src/bindings/')
  ) {
    return 'fundamental';
  }
  return 'specialized';
}

function classifyCppIncludeTarget(incPath, currentRelPath) {
  if (incPath.startsWith('arkhe/core/')) {
    return 'core';
  }
  if (incPath.startsWith('arkhe/interfaces/')) {
    return 'interfaces';
  }
  if (incPath.startsWith('arkhe/physics/')) {
    return 'physics';
  }
  if (incPath.startsWith('emscripten/')) {
    return 'emscripten';
  }
  if (incPath === 'iostream' || incPath === 'cstdio' || incPath === 'stdio.h') {
    return 'console_io';
  }
  if (incPath.includes('simulations/')) {
    const match = incPath.match(/simulations\/([^/]+)\//);
    return `simulations:${match ? match[1] : 'unknown'}`;
  }
  if (currentRelPath.startsWith('engine/src/simulations/')) {
    const currentSim = currentRelPath.split('/')[3];
    const currentDir = path.dirname(path.join(ROOT_DIR, currentRelPath));
    const resolved = path.relative(ROOT_DIR, path.resolve(currentDir, incPath));
    if (resolved.startsWith('engine/src/simulations/')) {
      const targetSim = resolved.split('/')[3];
      return targetSim === currentSim ? `simulations:${currentSim}` : `simulations:${targetSim}`;
    }
  }
  return 'external';
}

function countTopLevelCppClasses(stripped) {
  let braceDepth = 0;
  let namespaceDepth = 0;
  let count = 0;
  const lines = stripped.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^namespace\b[^{;]*\{/.test(trimmed)) {
      namespaceDepth += 1;
    } else if (
      braceDepth <= namespaceDepth &&
      !trimmed.startsWith('enum ') &&
      /(?:^|\btemplate\s*<[^>]+>\s*)\b(?:class|struct)\s+[A-Z][A-Za-z0-9_]*(?:\s+final)?\s*(?::[^{;]+)?\{/.test(trimmed)
    ) {
      count += 1;
    }

    for (const ch of line) {
      if (ch === '{') {
        braceDepth += 1;
      } else if (ch === '}') {
        braceDepth = Math.max(0, braceDepth - 1);
        if (braceDepth < namespaceDepth) {
          namespaceDepth = braceDepth;
        }
      }
    }
  }
  return count;
}

function resolveCppLocalInclude(filePath, incPath) {
  const candidates = [
    path.resolve(path.dirname(filePath), incPath),
    path.join(ROOT_DIR, 'engine/include', incPath),
    path.join(ROOT_DIR, 'engine/src', incPath),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function analyzeCppFiles() {
  const cppFiles = walkFiles(
    path.join(ROOT_DIR, 'engine'),
    (f) =>
      (f.endsWith('.hpp') || f.endsWith('.cpp')) &&
      !f.includes(`${path.sep}tests${path.sep}`),
  );

  /** @type {Map<string, string[]>} */
  const includeGraph = new Map();
  /** @type {Set<string>} */
  const registeredSimulationIds = new Set();

  for (const file of cppFiles) {
    const rel = path.relative(ROOT_DIR, file);
    const raw = fs.readFileSync(file, 'utf8');
    const stripped = stripCppCommentsAndStrings(raw);
    const layer = classifyCppLayer(rel);
    const tier = classifyCppTier(rel);
    const limits = policy.tiers[tier];

    // Collect registered simulation IDs (for cross-layer TS <-> C++ contract verification)
    for (const match of raw.matchAll(/ARKHE_REGISTER_SIMULATION\s*\(\s*"([^"]+)"/g)) {
      registeredSimulationIds.add(match[1]);
    }

    // Check RAII & Pure Headless engine discipline
    if (/\bnew\s+[A-Za-z_:]/.test(stripped)) {
      addViolation('cpp-raii', file, 'Raw `new` expression detected. Use RAII (std::unique_ptr, std::vector, stack allocation).');
    }
    if (/(?<!=\s*)\bdelete(?:\s*\[\s*\])?\s+[A-Za-z_(]/.test(stripped)) {
      addViolation('cpp-raii', file, 'Raw `delete` expression detected. Use RAII instead of manual memory management.');
    }
    if (/\bstd::(?:cout|cerr|clog)\b|\bprintf\s*\(/.test(stripped)) {
      addViolation('cpp-headless', file, 'Console I/O detected in engine core/simulations. Keep the engine pure and headless.');
    }

    // Parse #include directives & enforce layer matrix
    const edges = [];
    const internalDomains = new Set();
    for (const match of raw.matchAll(/^\s*#\s*include\s*([<"])([^>"]+)[>"]/gm)) {
      const delimiter = match[1];
      const incPath = match[2];
      const targetLayer = classifyCppIncludeTarget(incPath, rel);

      if (targetLayer === 'console_io') {
        addViolation('cpp-boundary', file, `Forbidden console I/O header <${incPath}> in headless engine.`);
      }

      if (targetLayer === 'emscripten' && layer !== 'bindings') {
        addViolation('cpp-boundary', file, `Emscripten header <${incPath}> is strictly isolated to engine/src/bindings/.`);
      }

      if (layer === 'core' && targetLayer !== 'core' && targetLayer !== 'external') {
        // engine/src/core/simulation_registry.cpp implements the registry declared in interfaces/
        const allowedRegistryImpl =
          rel === 'engine/src/core/simulation_registry.cpp' && incPath === 'arkhe/interfaces/simulation_registry.hpp';
        if (!allowedRegistryImpl) {
          addViolation('cpp-boundary', file, `Core layer must not depend on ${targetLayer} (${incPath}).`);
        }
      }

      if (layer === 'interfaces' && !['core', 'interfaces', 'external'].includes(targetLayer)) {
        addViolation('cpp-boundary', file, `Interfaces layer must not depend on ${targetLayer} (${incPath}).`);
      }

      if (layer === 'physics' && !['core', 'interfaces', 'physics', 'external'].includes(targetLayer)) {
        addViolation('cpp-boundary', file, `Physics layer must not depend on ${targetLayer} (${incPath}).`);
      }

      if (layer.startsWith('simulations:')) {
        if (targetLayer.startsWith('simulations:') && targetLayer !== layer) {
          addViolation(
            'cpp-boundary',
            file,
            `Simulation "${layer}" must not include another simulation "${targetLayer}" (${incPath}). Simulations must be independent plugins.`,
          );
        }
        if (targetLayer === 'bindings') {
          addViolation('cpp-boundary', file, `Simulation must not depend on bindings (${incPath}).`);
        }
      }

      if (layer === 'bindings' && targetLayer.startsWith('simulations:')) {
        addViolation(
          'cpp-ocp',
          file,
          `OCP violation: wasm_bridge/bindings must NEVER include concrete simulations (${incPath}). Use SimulationRegistry.`,
        );
      }

      if (targetLayer !== 'external' && targetLayer !== 'console_io') {
        internalDomains.add(targetLayer.split(':')[0]);
      }

      if (delimiter === '"') {
        const resolved = resolveCppLocalInclude(file, incPath);
        if (resolved !== null) {
          edges.push(resolved);
        }
      }
    }
    includeGraph.set(file, edges);

    // Responsibility & anti-God-file analysis (NO raw line counts)
    // Count only namespace-level class/struct definitions (not `enum class`, not private nested structs)
    const topLevelClasses = countTopLevelCppClasses(stripped);
    const enumDeclMatches = [...stripped.matchAll(/\benum\s+class\s+([A-Z][A-Za-z0-9_]*)/g)];
    const usingAliasMatches = [...stripped.matchAll(/\busing\s+([A-Z][A-Za-z0-9_]*)\s*=/g)];
    const constexprConsts = [...stripped.matchAll(/\bconstexpr\s+[A-Za-z0-9_:<>,\s]+\bk[A-Z][A-Za-z0-9_]*\s*=/g)];
    const functionDefs = [
      ...stripped.matchAll(
        /(?:^|\n)\s*(?:template\s*<[^>]+>\s*)?(?:(?:inline|constexpr|static|virtual|explicit|\[\[nodiscard\]\])\s+)*[A-Za-z_][A-Za-z0-9_:<>~*&\s]+\b([A-Za-z_~][A-Za-z0-9_:~]*|operator\s*[^\s(]+)\s*\([^;{}]*\)\s*(?:const\s*)?(?:noexcept\s*)?(?:override\s*)?(?:=\s*0\s*;|=\s*default\s*;|\{)/g,
      ),
    ].filter((m) => !['if', 'for', 'while', 'switch', 'catch', 'return'].includes(m[1]));

    const concreteClassCount = topLevelClasses;
    const distinctResponsibilities = Math.max(
      functionDefs.length + enumDeclMatches.length + usingAliasMatches.length + (constexprConsts.length >= 2 ? 2 : constexprConsts.length),
      concreteClassCount,
    );

    if (concreteClassCount > limits.maxConcreteClasses) {
      addViolation(
        'anti-god-file',
        file,
        `Tier "${tier}" allows at most ${limits.maxConcreteClasses} concrete class/struct declarations per file, found ${concreteClassCount}. Split unrelated types.`,
      );
    }

    if (internalDomains.size > limits.maxInternalDomains) {
      addViolation(
        'anti-god-file',
        file,
        `High cross-domain fan-out: imports ${internalDomains.size} internal domains (${[...internalDomains].join(', ')}), max allowed is ${limits.maxInternalDomains}.`,
      );
    }

    if (distinctResponsibilities < limits.minResponsibilities) {
      addViolation(
        'responsibility-floor',
        file,
        `Tier "${tier}" requires at least ${limits.minResponsibilities} cohesive responsibilities (avoiding fragmented micro-files in core/infrastructure), found ${distinctResponsibilities}.`,
      );
    }

    report.push({
      file: rel,
      tier,
      responsibilities: distinctResponsibilities,
      classes: concreteClassCount,
      domains: internalDomains.size,
    });
  }

  detectCycles(includeGraph, 'cpp-cycle', 'Circular C++ #include cycle detected');
  return registeredSimulationIds;
}

function classifyTsLayer(relPath) {
  if (relPath.startsWith('web/src/app/bridge/')) {
    return 'bridge';
  }
  if (relPath.startsWith('web/src/app/renderer/primitives/')) {
    return 'renderer-primitives';
  }
  if (relPath.startsWith('web/src/app/renderer/')) {
    return 'renderer';
  }
  if (relPath.startsWith('web/src/app/shared-ui/katex-formula/')) {
    return 'shared-ui-katex';
  }
  if (relPath.startsWith('web/src/app/shared-ui/')) {
    return 'shared-ui';
  }
  if (relPath === 'web/src/app/lessons/lesson-registry.ts') {
    return 'lesson-registry';
  }
  if (relPath.startsWith('web/src/app/lessons/')) {
    const slug = relPath.split('/')[4] ?? 'unknown';
    return `lesson:${slug}`;
  }
  return 'app-shell';
}

function classifyTsTier(relPath) {
  if (
    relPath.endsWith('.interface.ts') ||
    relPath.endsWith('.types.ts') ||
    relPath.endsWith('.model.ts') ||
    relPath.endsWith('.token.ts') ||
    relPath.endsWith('.routes.ts') ||
    relPath.endsWith('.config.ts') ||
    relPath.endsWith('lesson-registry.ts')
  ) {
    return 'contract';
  }
  if (
    relPath.startsWith('web/src/app/bridge/') ||
    relPath === 'web/src/app/renderer/three-renderer.service.ts'
  ) {
    return 'fundamental';
  }
  return 'specialized';
}

function resolveTsRelativeImport(fromFile, specifier) {
  if (!specifier.startsWith('.')) {
    return null;
  }
  const base = path.resolve(path.dirname(fromFile), specifier);
  for (const candidate of [base, `${base}.ts`, path.join(base, 'index.ts')]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function countInjectCalls(node) {
  let count = 0;
  function visit(n) {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'inject') {
      count += 1;
    }
    ts.forEachChild(n, visit);
  }
  visit(node);
  return count;
}

function analyzeTsFiles(registeredSimulationIds) {
  const tsFiles = walkFiles(
    path.join(ROOT_DIR, 'web/src'),
    (f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'),
  );

  /** @type {Map<string, string[]>} */
  const importGraph = new Map();
  /** @type {Set<string>} */
  const referencedSimulationIds = new Set();
  /** @type {Map<string, string>} */
  const simulationIdSources = new Map();

  for (const file of tsFiles) {
    const rel = path.relative(ROOT_DIR, file);
    const raw = fs.readFileSync(file, 'utf8');
    const sourceFile = ts.createSourceFile(file, raw, ts.ScriptTarget.Latest, true);
    const layer = classifyTsLayer(rel);
    const tier = classifyTsTier(rel);
    const limits = policy.tiers[tier];

    const edges = [];
    const internalDomains = new Set();

    let concreteClasses = 0;
    let exportedRuntimeUnits = 0;
    let exportedContracts = 0;
    let totalBehavioralUnits = 0;

    for (const stmt of sourceFile.statements) {
      // 1. Inspect imports for architectural boundaries + circular dependency graph
      if (ts.isImportDeclaration(stmt) && ts.isStringLiteral(stmt.moduleSpecifier)) {
        const spec = stmt.moduleSpecifier.text;
        const isThree = spec === 'three' || spec.startsWith('three/');
        const isKatex = spec === 'katex' || spec.startsWith('katex/');
        const isAngular = spec.startsWith('@angular/');

        if (isThree && layer !== 'renderer' && layer !== 'renderer-primitives') {
          addViolation('ts-boundary', file, `Three.js import "${spec}" is forbidden outside web/src/app/renderer/.`);
        }
        if (isKatex && layer !== 'shared-ui-katex') {
          addViolation('ts-boundary', file, `KaTeX import "${spec}" is forbidden outside web/src/app/shared-ui/katex-formula/.`);
        }
        if (isAngular && layer === 'renderer-primitives') {
          addViolation('ts-boundary', file, `Renderer primitive must remain pure Three.js without Angular import "${spec}".`);
        }

        const resolved = resolveTsRelativeImport(file, spec);
        if (resolved !== null) {
          edges.push(resolved);
          const targetRel = path.relative(ROOT_DIR, resolved);
          const targetLayer = classifyTsLayer(targetRel);
          const targetTopDomain = targetLayer.split(':')[0].split('-')[0];
          const currentTopDomain = layer.split(':')[0].split('-')[0];
          if (targetTopDomain !== currentTopDomain && targetTopDomain !== 'app') {
            internalDomains.add(targetTopDomain);
          }

          // Strict 3-layer separation rules
          if (layer === 'bridge' && !['bridge'].includes(targetLayer)) {
            addViolation('ts-boundary', file, `Bridge layer must not depend on ${targetLayer} (${targetRel}).`);
          }
          if (
            (layer === 'renderer' || layer === 'renderer-primitives') &&
            !['renderer', 'renderer-primitives'].includes(targetLayer)
          ) {
            addViolation('ts-boundary', file, `Renderer layer must not depend on ${targetLayer} (${targetRel}).`);
          }
          if (layer === 'renderer-primitives' && targetRel.endsWith('three-renderer.service.ts')) {
            addViolation('ts-boundary', file, `Renderer primitive must not import ThreeRenderer3D orchestrator.`);
          }
          if (
            (layer === 'shared-ui' || layer === 'shared-ui-katex') &&
            !['shared-ui', 'shared-ui-katex'].includes(targetLayer)
          ) {
            addViolation('ts-boundary', file, `Shared UI must not depend on ${targetLayer} (${targetRel}).`);
          }
          if (layer.startsWith('lesson:')) {
            if (targetLayer.startsWith('lesson:') && targetLayer !== layer) {
              addViolation(
                'ts-boundary',
                file,
                `Lesson "${layer}" must not import another lesson "${targetLayer}" (${targetRel}).`,
              );
            }
            if (targetRel.endsWith('three-renderer.service.ts') || targetLayer === 'renderer-primitives') {
              addViolation(
                'ts-boundary',
                file,
                `Lesson must depend only on IRenderer3D contract & RENDERER_3D_FACTORY, never "${targetRel}".`,
              );
            }
          }
        }
      }

      const isExported =
        stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false;

      // 2. Inspect concrete classes & responsibilities
      if (ts.isClassDeclaration(stmt)) {
        concreteClasses += 1;
        if (isExported) {
          exportedRuntimeUnits += 1;
        }

        const publicMethods = stmt.members.filter(
          (m) =>
            ts.isMethodDeclaration(m) &&
            !m.modifiers?.some((mod) => mod.kind === ts.SyntaxKind.PrivateKeyword),
        );
        const hasReactiveConstructor = stmt.members.some(
          (m) => ts.isConstructorDeclaration(m) && m.body !== undefined,
        );
        const injectedDeps = countInjectCalls(stmt);

        if (publicMethods.length > limits.maxPublicMethodsPerClass) {
          addViolation(
            'anti-god-file',
            file,
            `Class "${stmt.name?.text ?? '<anonymous>'}" has ${publicMethods.length} public/protected methods (max ${limits.maxPublicMethodsPerClass} for tier "${tier}"). Decompose responsibilities.`,
          );
        }
        if (injectedDeps > limits.maxInjectedDependencies) {
          addViolation(
            'anti-god-file',
            file,
            `Class "${stmt.name?.text ?? '<anonymous>'}" injects ${injectedDeps} dependencies (max ${limits.maxInjectedDependencies}). Excess DI signals a God class.`,
          );
        }

        totalBehavioralUnits += Math.max(publicMethods.length, hasReactiveConstructor ? 1 : 1);
      } else if (ts.isFunctionDeclaration(stmt)) {
        if (isExported) {
          exportedRuntimeUnits += 1;
          totalBehavioralUnits += 1;
        }
      } else if (ts.isVariableStatement(stmt)) {
        if (isExported) {
          exportedRuntimeUnits += stmt.declarationList.declarations.length;
          totalBehavioralUnits += stmt.declarationList.declarations.length;
        }
        // Check LessonConfig.simulationId cross-layer references
        for (const decl of stmt.declarationList.declarations) {
          if (decl.initializer && ts.isObjectLiteralExpression(decl.initializer)) {
            for (const prop of decl.initializer.properties) {
              if (
                ts.isPropertyAssignment(prop) &&
                ts.isIdentifier(prop.name) &&
                prop.name.text === 'simulationId' &&
                ts.isStringLiteral(prop.initializer)
              ) {
                referencedSimulationIds.add(prop.initializer.text);
                simulationIdSources.set(prop.initializer.text, file);
              }
            }
          }
        }
      } else if (ts.isInterfaceDeclaration(stmt) || ts.isTypeAliasDeclaration(stmt)) {
        if (isExported) {
          exportedContracts += 1;
        }
      }
    }

    importGraph.set(file, edges);

    // Bootstrap entrypoint (main.ts) has 1 expression statement responsibility
    const isBootstrap = rel === 'web/src/main.ts';
    const distinctResponsibilities = isBootstrap
      ? 1
      : Math.max(totalBehavioralUnits, exportedContracts > 0 ? Math.min(exportedContracts, 2) : 0);

    if (concreteClasses > limits.maxConcreteClasses) {
      addViolation(
        'anti-god-file',
        file,
        `Tier "${tier}" allows at most ${limits.maxConcreteClasses} concrete class(es) per file, found ${concreteClasses}.`,
      );
    }

    if (exportedRuntimeUnits > limits.maxExportedRuntimeUnits) {
      addViolation(
        'anti-god-file',
        file,
        `Tier "${tier}" allows at most ${limits.maxExportedRuntimeUnits} exported runtime units per file, found ${exportedRuntimeUnits}.`,
      );
    }

    if (internalDomains.size > limits.maxInternalDomains) {
      addViolation(
        'anti-god-file',
        file,
        `High cross-domain fan-out: imports ${internalDomains.size} internal domains (${[...internalDomains].join(', ')}), max allowed is ${limits.maxInternalDomains}.`,
      );
    }

    if (distinctResponsibilities < limits.minResponsibilities) {
      addViolation(
        'responsibility-floor',
        file,
        `Tier "${tier}" requires at least ${limits.minResponsibilities} cohesive responsibilities (avoiding fragmented micro-files in core/infrastructure), found ${distinctResponsibilities}.`,
      );
    }

    report.push({
      file: rel,
      tier,
      responsibilities: distinctResponsibilities,
      classes: concreteClasses,
      domains: internalDomains.size,
    });
  }

  detectCycles(importGraph, 'ts-cycle', 'Circular TypeScript import cycle detected');

  // Cross-layer contract check: every LessonConfig.simulationId must be registered in C++ engine
  for (const simId of referencedSimulationIds) {
    if (!registeredSimulationIds.has(simId)) {
      addViolation(
        'cross-layer-contract',
        simulationIdSources.get(simId) ?? path.join(ROOT_DIR, 'web/src/app/lessons'),
        `Lesson references simulationId "${simId}", which is NOT registered via ARKHE_REGISTER_SIMULATION in C++ engine.`,
      );
    }
  }
}

function detectCycles(graph, category, label) {
  const state = new Map(); // 0=unvisited, 1=visiting, 2=visited
  const stack = [];

  function dfs(node) {
    state.set(node, 1);
    stack.push(node);
    for (const neighbor of graph.get(node) ?? []) {
      const neighborState = state.get(neighbor) ?? 0;
      if (neighborState === 1) {
        const cycleStart = stack.indexOf(neighbor);
        const cyclePath = [...stack.slice(cycleStart), neighbor]
          .map((f) => path.relative(ROOT_DIR, f))
          .join(' -> ');
        addViolation(category, node, `${label}: ${cyclePath}`);
      } else if (neighborState === 0) {
        dfs(neighbor);
      }
    }
    stack.pop();
    state.set(node, 2);
  }

  for (const node of graph.keys()) {
    if ((state.get(node) ?? 0) === 0) {
      dfs(node);
    }
  }
}

const registeredSimulations = analyzeCppFiles();
analyzeTsFiles(registeredSimulations);

const fundamentalCount = report.filter((r) => r.tier === 'fundamental').length;
const specializedCount = report.filter((r) => r.tier === 'specialized').length;
const contractCount = report.filter((r) => r.tier === 'contract').length;

console.log(
  `Architecture & Responsibility Audit: ${report.length} files checked ` +
    `(${fundamentalCount} fundamental [min 2 resp], ${specializedCount} specialized [min 1 resp], ${contractCount} contract).`,
);
console.log(`Registered C++ simulations verified: [${[...registeredSimulations].join(', ')}]`);

if (process.argv.includes('--verbose')) {
  for (const item of report) {
    console.log(
      `  [${item.tier.padEnd(11)}] resp=${String(item.responsibilities).padStart(2)} classes=${item.classes} domains=${item.domains}  ${item.file}`,
    );
  }
}

if (violations.length > 0) {
  console.error(`\nFound ${violations.length} architectural/discipline violation(s):`);
  for (const v of violations) {
    console.error(`  [${v.category}] ${v.file}: ${v.message}`);
  }
  process.exit(1);
}

console.log('Architecture, layer boundaries, OCP, RAII, and responsibility discipline: OK.');
