/**
 * ============================================================================
 * ROTAS FILHAS /forms — o alvo do `loadChildren` (app.routes.ts)
 * ============================================================================
 *
 * `loadChildren: () => import('./pages/forms/forms.routes')` carrega ESTE
 * arquivo (e tudo que ele importa) num chunk separado. O `export default`
 * permite omitir o `.then(m => m.ROTAS)` no app.routes.ts.
 *
 * O FormsShell é um componente de LAYOUT: renderiza as abas e um
 * <router-outlet> próprio, onde as rotas filhas aparecem — rotas aninhadas
 * geram outlets aninhados.
 * ============================================================================
 */
import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet, Routes } from '@angular/router';

@Component({
  selector: 'app-forms-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <h1 class="text-2xl font-bold">Formulários</h1>
    <p class="mb-4 text-sm text-slate-400">
      O MESMO formulário implementado de dois jeitos — compare os arquivos lado a lado.
    </p>

    <div class="mb-6 flex gap-2 border-b border-slate-800">
      <a
        routerLink="reactive"
        routerLinkActive="border-amber-400 text-amber-300"
        class="border-b-2 border-transparent px-4 py-2 text-sm hover:text-amber-200"
        >Reactive Forms</a
      >
      <a
        routerLink="signal"
        routerLinkActive="border-amber-400 text-amber-300"
        class="border-b-2 border-transparent px-4 py-2 text-sm hover:text-amber-200"
        >Signal Forms</a
      >
    </div>

    <!-- Outlet aninhado: as rotas filhas renderizam aqui -->
    <router-outlet />
  `,
})
export class FormsShell {}

const FORMS_ROUTES: Routes = [
  {
    path: '',
    component: FormsShell,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'reactive' },
      {
        path: 'reactive',
        title: 'Reactive Forms',
        loadComponent: () => import('./reactive-form').then((m) => m.ReactiveFormPage),
      },
      {
        path: 'signal',
        title: 'Signal Forms',
        loadComponent: () => import('./signal-form').then((m) => m.SignalFormPage),
      },
    ],
  },
];

export default FORMS_ROUTES;
