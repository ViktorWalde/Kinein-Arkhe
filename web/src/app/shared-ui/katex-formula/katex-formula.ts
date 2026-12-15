import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  viewChild,
} from '@angular/core';
import katex from 'katex';

@Component({
  selector: 'arkhe-katex-formula',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div #formulaHost class="arkhe-katex"></div>`,
  styles: `
    .arkhe-katex {
      overflow-x: auto;
      padding: 0.25rem 0;
    }
  `,
})
export class KatexFormulaComponent {
  public readonly latex = input.required<string>();
  public readonly displayMode = input<boolean>(true);

  private readonly formulaHost = viewChild.required<ElementRef<HTMLElement>>('formulaHost');

  public constructor() {
    effect(() => {
      const host = this.formulaHost().nativeElement;
      katex.render(this.latex(), host, {
        displayMode: this.displayMode(),
        throwOnError: false,
        strict: 'warn',
      });
    });
  }
}
