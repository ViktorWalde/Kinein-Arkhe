export type CurriculumPhase = 0 | 1 | 2 | 3 | 4 | 5;

export interface ParamSliderConfig {
  readonly paramId: number;
  readonly label: string;
  readonly symbol: string;
  readonly unit?: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly defaultValue: number;
}

export interface FormulaConfig {
  readonly label: string;
  readonly latex: string;
}

export interface LessonConfig {
  readonly slug: string;
  readonly simulationId: string;
  readonly phase: CurriculumPhase;
  readonly title: string;
  readonly motivatingQuestion: string;
  readonly parameters: readonly ParamSliderConfig[];
  readonly formulas: readonly FormulaConfig[];
}
