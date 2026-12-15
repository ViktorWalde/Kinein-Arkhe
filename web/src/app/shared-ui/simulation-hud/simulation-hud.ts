import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { KatexFormulaComponent } from '../katex-formula/katex-formula';
import { LessonConfig } from '../lesson-config.model';

export interface ParamChangeEvent {
  readonly paramId: number;
  readonly value: number;
}

@Component({
  selector: 'arkhe-simulation-hud',
  imports: [KatexFormulaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './simulation-hud.html',
  styleUrl: './simulation-hud.scss',
})
export class SimulationHudComponent {
  public readonly config = input.required<LessonConfig>();
  public readonly isPlaying = input.required<boolean>();
  public readonly paramValues = input.required<ReadonlyMap<number, number>>();

  public readonly togglePlay = output();
  public readonly stepOnce = output();
  public readonly resetSimulation = output();
  public readonly paramChange = output<ParamChangeEvent>();

  protected valueFor(paramId: number, fallback: number): number {
    return this.paramValues().get(paramId) ?? fallback;
  }

  protected onSliderInput(paramId: number, event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) {
      return;
    }
    const value = Number(event.target.value);
    if (Number.isFinite(value)) {
      this.paramChange.emit({ paramId, value });
    }
  }
}
