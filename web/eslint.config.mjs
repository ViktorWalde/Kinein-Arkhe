import eslint from '@eslint/js';
import angular from 'angular-eslint';
import eslintConfigPrettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

const THREE_RESTRICTION = {
  group: ['three', 'three/*'],
  message:
    'Three.js is isolated inside src/app/renderer/. Use IRenderer3D and RENDERER_3D_FACTORY instead.',
};

const KATEX_RESTRICTION = {
  group: ['katex', 'katex/*'],
  message:
    'KaTeX is encapsulated inside src/app/shared-ui/katex-formula/. Use <arkhe-katex-formula> instead.',
};

export default tseslint.config(
  {
    ignores: ['dist/**', '.angular/**', 'public/wasm/**'],
  },
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      ...tseslint.configs.strictTypeChecked,
      ...tseslint.configs.stylisticTypeChecked,
      ...angular.configs.tsRecommended,
      eslintConfigPrettier,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    processor: angular.processInlineTemplates,
    rules: {
      // Angular selector & Zoneless / OnPush discipline
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'arkhe', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'arkhe', style: 'kebab-case' },
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/prefer-standalone': 'error',
      '@angular-eslint/no-async-lifecycle-method': 'error',
      '@angular-eslint/no-empty-lifecycle-method': 'error',
      '@angular-eslint/use-lifecycle-interface': 'error',

      // Responsibility & complexity discipline (NO line-count caps — measure decisions & structure)
      complexity: ['error', { max: 12 }],
      'max-depth': ['error', 4],
      'max-params': ['error', 5],
      'max-classes-per-file': ['error', 1],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    // Fundamental infrastructure modules may co-locate up to 2 cohesive classes when appropriate
    files: ['src/app/bridge/**/*.ts', 'src/app/renderer/three-renderer.service.ts'],
    rules: {
      'max-classes-per-file': ['error', 2],
    },
  },
  {
    // Default layer boundary for app shell & entrypoints
    files: ['src/main.ts', 'src/app/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [THREE_RESTRICTION, KATEX_RESTRICTION] }],
    },
  },
  {
    // Layer 2 (Bridge): isolated from Renderer, Shared UI, Lessons, Three.js and KaTeX
    files: ['src/app/bridge/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            THREE_RESTRICTION,
            KATEX_RESTRICTION,
            {
              group: ['**/renderer/**', '**/shared-ui/**', '**/lessons/**'],
              message: 'Bridge layer must stay independent from Renderer, Shared UI, and Lessons.',
            },
          ],
        },
      ],
    },
  },
  {
    // Layer 3a (Renderer): may use Three.js, but isolated from Bridge, Shared UI, Lessons and KaTeX
    files: ['src/app/renderer/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            KATEX_RESTRICTION,
            {
              group: ['**/bridge/**', '**/shared-ui/**', '**/lessons/**'],
              message: 'Renderer layer must stay independent from Bridge, Shared UI, and Lessons.',
            },
          ],
        },
      ],
    },
  },
  {
    // Renderer primitives: pure Three.js helpers, never Angular or ThreeRenderer3D
    files: ['src/app/renderer/primitives/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            KATEX_RESTRICTION,
            {
              group: ['@angular/*', '**/three-renderer.service', '**/bridge/**', '**/shared-ui/**', '**/lessons/**'],
              message:
                'Renderer primitives must remain pure Three.js modules without Angular or orchestrator dependencies.',
            },
          ],
        },
      ],
    },
  },
  {
    // Layer 3b (Shared UI): isolated from Bridge, Renderer, Lessons and Three.js
    files: ['src/app/shared-ui/**/*.ts'],
    ignores: ['src/app/shared-ui/katex-formula/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            THREE_RESTRICTION,
            KATEX_RESTRICTION,
            {
              group: ['**/bridge/**', '**/renderer/**', '**/lessons/**'],
              message: 'Shared UI must remain reusable and independent from Bridge, Renderer, and Lessons.',
            },
          ],
        },
      ],
    },
  },
  {
    // KaTeX wrapper: allowed to import katex, isolated from Three.js, Bridge, Renderer, Lessons
    files: ['src/app/shared-ui/katex-formula/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            THREE_RESTRICTION,
            {
              group: ['**/bridge/**', '**/renderer/**', '**/lessons/**'],
              message: 'KaTeX formula component must remain an isolated Shared UI primitive.',
            },
          ],
        },
      ],
    },
  },
  {
    // Layer 3c (Lessons): consume only contracts (IRenderer3D, Bridge, Shared UI), never Three.js/KaTeX/internals
    files: ['src/app/lessons/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            THREE_RESTRICTION,
            KATEX_RESTRICTION,
            {
              group: ['**/three-renderer.service', '**/renderer/primitives/*'],
              message:
                'Lessons must consume IRenderer3D via RENDERER_3D_FACTORY, never concrete renderer internals.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.spec.ts'],
    rules: {
      'max-classes-per-file': 'off',
      complexity: 'off',
    },
  },
  {
    files: ['**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
      eslintConfigPrettier,
    ],
  },
);
