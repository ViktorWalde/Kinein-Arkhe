import { CurriculumPhase } from '../shared-ui/lesson-config.model';

export interface LessonCatalogEntry {
  readonly slug: string;
  readonly phase: CurriculumPhase;
  readonly title: string;
  readonly summary: string;
}

/**
 * Central catalog of lessons.
 * Adding a new video/lesson only appends an entry here and its lazy route in app.routes.ts.
 */
export const LESSON_CATALOG: readonly LessonCatalogEntry[] = [
  {
    slug: 'sandbox-origin',
    phase: 0,
    title: 'Origem em R³ — Movimento Circular de Referência',
    summary:
      'Cena base de arquitetura: valida o pipeline C++23 -> WASM Zero-Copy -> IRenderer3D -> HUD Declarativo.',
  },
];
