import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'lessons/sandbox-origin',
  },
  {
    path: 'lessons/sandbox-origin',
    loadComponent: () =>
      import('./lessons/sandbox-origin/sandbox-origin.lesson').then(
        (m) => m.SandboxOriginLessonComponent,
      ),
  },
  {
    path: '**',
    redirectTo: 'lessons/sandbox-origin',
  },
];
