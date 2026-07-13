/**
 * ============================================================================
 * ROTAS — lazy loading (o arquivo-chave do conceito de code splitting)
 * ============================================================================
 *
 * TODAS as páginas são carregadas sob demanda, de duas formas:
 *
 *   1. `loadComponent` → lazy de UM componente standalone. O bundler gera um
 *      chunk separado por página; o JS só é baixado quando a rota é visitada
 *      (confira os arquivos `chunk-*.js` na aba Network ao navegar).
 *
 *   2. `loadChildren` → lazy de um CONJUNTO de rotas filhas (ver /forms).
 *      Útil para agrupar uma feature inteira (layout + subpáginas) num
 *      único ponto de entrada.
 *
 * Detalhes de boas práticas:
 *   - `title` define o título da aba do navegador por rota (Title Strategy);
 *   - o import dinâmico `then(m => m.X)` seleciona o export nomeado;
 *   - `**` (wildcard) captura URLs desconhecidas e redireciona.
 *
 * Doc: https://angular.dev/guide/routing/define-routes
 * ============================================================================
 */
import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'PokeDex de Estudo',
    loadComponent: () => import('./pages/home').then((m) => m.HomePage),
  },
  {
    path: 'pokemon',
    title: 'Pokédex — httpResource',
    loadComponent: () => import('./pages/pokemon-list').then((m) => m.PokemonListPage),
  },
  {
    // `:name` é um parâmetro dinâmico. Graças ao `withComponentInputBinding()`
    // (app.config.ts), ele chega ao componente como um `input()` comum.
    path: 'pokemon/:name',
    title: 'Detalhe — HttpClient + toSignal',
    loadComponent: () => import('./pages/pokemon-detail').then((m) => m.PokemonDetailPage),
  },
  {
    path: 'search',
    title: 'Busca — interop signals ⇄ RxJS',
    loadComponent: () => import('./pages/search').then((m) => m.SearchPage),
  },
  {
    path: 'favorites',
    title: 'Favoritos — signal store',
    loadComponent: () => import('./pages/favorites').then((m) => m.FavoritesPage),
  },
  {
    // loadChildren: carrega um ARQUIVO DE ROTAS inteiro sob demanda.
    // O `export default` de forms.routes.ts dispensa o `.then(...)`.
    path: 'forms',
    loadChildren: () => import('./pages/forms/forms.routes'),
  },
  // Wildcard SEMPRE por último — as rotas casam na ordem de declaração.
  { path: '**', redirectTo: '' },
];
