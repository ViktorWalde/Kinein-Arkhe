import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ManagedSimulation, WasmBridgeService } from '../../bridge/wasm-bridge.service';
import {
  IRenderer3D,
  ParticleCloudHandle,
  TrajectoryTrailHandle,
  VectorArrow3DHandle,
} from '../../renderer/renderer-3d.interface';
import { RENDERER_3D_FACTORY } from '../../renderer/renderer-3d.token';
import { LessonConfig } from '../../shared-ui/lesson-config.model';
import {
  ParamChangeEvent,
  SimulationHudComponent,
} from '../../shared-ui/simulation-hud/simulation-hud';

const LESSON_CONFIG: LessonConfig = {
  slug: 'sandbox-origin',
  simulationId: 'reference_orbit',
  phase: 0,
  title: 'Origem em R³ — Órbita de Referência',
  motivatingQuestion:
    'Como as coordenadas (x, y, z) de um ponto mudam quando giramos em torno da origem com raio e velocidade angular ajustáveis?',
  parameters: [
    {
      paramId: 0,
      label: 'Raio',
      symbol: 'R',
      unit: 'm',
      min: 0.5,
      max: 5.0,
      step: 0.1,
      defaultValue: 2.0,
    },
    {
      paramId: 1,
      label: 'Velocidade angular',
      symbol: 'ω',
      unit: 'rad/s',
      min: -6.0,
      max: 6.0,
      step: 0.1,
      defaultValue: 1.0,
    },
    {
      paramId: 2,
      label: 'Elevação',
      symbol: 'y',
      unit: 'm',
      min: -3.0,
      max: 3.0,
      step: 0.1,
      defaultValue: 0.0,
    },
  ],
  formulas: [
    {
      label: 'Posição paramétrica em R³',
      latex: String.raw`\vec{r}(t) = \big(R\cos(\omega t),\; y,\; R\sin(\omega t)\big)`,
    },
  ],
};

@Component({
  selector: 'arkhe-sandbox-origin-lesson',
  imports: [SimulationHudComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sandbox-origin.lesson.html',
  styleUrl: './sandbox-origin.lesson.scss',
})
export class SandboxOriginLessonComponent implements AfterViewInit, OnDestroy {
  private readonly wasmBridge = inject(WasmBridgeService);
  private readonly createRenderer = inject(RENDERER_3D_FACTORY);

  protected readonly canvasHost = viewChild.required<ElementRef<HTMLElement>>('canvasHost');
  protected readonly config = LESSON_CONFIG;
  protected readonly isPlaying = signal<boolean>(true);
  protected readonly wasmError = signal<string | null>(null);
  protected readonly paramValues = signal<ReadonlyMap<number, number>>(
    new Map(LESSON_CONFIG.parameters.map((p) => [p.paramId, p.defaultValue])),
  );

  private renderer: IRenderer3D | null = null;
  private simulation: ManagedSimulation | null = null;
  private particles: ParticleCloudHandle | null = null;
  private radiusVector: VectorArrow3DHandle | null = null;
  private trail: TrajectoryTrailHandle | null = null;
  private destroyed = false;

  public ngAfterViewInit(): void {
    const renderer = this.createRenderer();
    renderer.mount(this.canvasHost().nativeElement, {
      position: [5, 4, 6],
      target: [0, 0, 0],
    });
    renderer.addGridPlane({ size: 12, divisions: 12 });
    renderer.addAxis3D({ length: 4 });

    this.particles = renderer.addParticleCloud({ maxCount: 1, radius: 0.22 });
    this.radiusVector = renderer.addVectorArrow3D({
      origin: [0, 0, 0],
      direction: [1, 0, 0],
      length: 2,
      color: 0x38bdf8,
    });
    this.trail = renderer.addTrajectoryTrail({ maxPoints: 360, color: 0xf59e0b });
    this.renderer = renderer;

    void this.initSimulation();
  }

  public ngOnDestroy(): void {
    this.destroyed = true;
    this.simulation?.dispose();
    this.simulation = null;
    this.renderer?.dispose();
    this.renderer = null;
  }

  protected onTogglePlay(): void {
    this.isPlaying.update((playing) => !playing);
  }

  protected onStepOnce(): void {
    this.isPlaying.set(false);
    if (this.simulation !== null) {
      this.simulation.stepFixed(1 / 60);
      this.syncVisuals(true);
    }
  }

  protected onReset(): void {
    this.trail?.clear();
    if (this.simulation !== null) {
      this.simulation.reset();
      this.syncVisuals(true);
    }
  }

  protected onParamChange(event: ParamChangeEvent): void {
    const next = new Map(this.paramValues());
    next.set(event.paramId, event.value);
    this.paramValues.set(next);

    if (this.simulation !== null) {
      this.simulation.setParam(event.paramId, event.value);
      this.syncVisuals(false);
    }
  }

  private async initSimulation(): Promise<void> {
    try {
      const sim = await this.wasmBridge.createSimulation(this.config.simulationId);
      if (this.destroyed) {
        sim.dispose();
        return;
      }

      for (const [paramId, value] of this.paramValues()) {
        sim.setParam(paramId, value);
      }

      this.simulation = sim;
      this.syncVisuals(true);

      this.renderer?.startLoop((dt) => {
        if (this.isPlaying() && this.simulation !== null) {
          const steps = this.simulation.advance(dt);
          if (steps > 0) {
            this.syncVisuals(true);
          }
        }
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Falha ao carregar módulo WebAssembly.';
      this.wasmError.set(
        `${message} Execute "./scripts/build-wasm.sh release" para gerar web/public/wasm/arkhe_wasm.wasm.`,
      );
      this.renderer?.startLoop(() => {
        // Keep orbit camera responsive even before WASM binary is built
      });
    }
  }

  private syncVisuals(recordTrail: boolean): void {
    if (this.simulation === null) {
      return;
    }

    const positions = this.simulation.readPositions();
    const count = this.simulation.elementCount();
    this.particles?.syncPositions(positions, count);

    if (count > 0) {
      const x = positions[0] ?? 0;
      const y = positions[1] ?? 0;
      const z = positions[2] ?? 0;
      const length = Math.hypot(x, y, z);
      this.radiusVector?.update([0, 0, 0], [x, y, z], length);
      if (recordTrail) {
        this.trail?.pushPoint(x, y, z);
      }
    }
  }
}
