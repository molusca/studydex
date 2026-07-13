/**
 * ============================================================================
 * SHELL — componente raiz: navbar fixa + <router-outlet>
 * ============================================================================
 *
 * CONCEITOS:
 *   - Componente standalone com template inline (padrão deste repositório);
 *   - `routerLink` / `routerLinkActive`: navegação SPA sem recarregar a
 *     página (é a navegação que dispara o download dos chunks lazy);
 *   - O badge de favoritos lê `favorites.count()` — um `computed` do store.
 *     Como a navbar vive fora das páginas, ela demonstra o estado GLOBAL:
 *     favoritar em qualquer página atualiza o badge na hora, sem @Input,
 *     sem EventEmitter, sem subscribe.
 * ============================================================================
 */
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FavoritesStore } from './core/favorites.store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-slate-950 text-slate-100">
      <nav class="sticky top-0 z-10 border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div class="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-3">
          <a routerLink="/" class="mr-4 text-lg font-bold text-amber-400">⚡ PokeDex de Estudo</a>

          <!--
            routerLinkActive adiciona a classe quando a rota está ativa.
            [routerLinkActiveOptions]="{ exact: true }" na home evita que
            "/" fique marcado como ativo em TODAS as rotas (todas começam com /).
          -->
          <a
            routerLink="/"
            routerLinkActive="bg-slate-800 text-amber-300"
            [routerLinkActiveOptions]="{ exact: true }"
            class="rounded-md px-3 py-1.5 text-sm hover:bg-slate-800"
            >Início</a
          >
          <a
            routerLink="/pokemon"
            routerLinkActive="bg-slate-800 text-amber-300"
            class="rounded-md px-3 py-1.5 text-sm hover:bg-slate-800"
            >Pokédex</a
          >
          <a
            routerLink="/search"
            routerLinkActive="bg-slate-800 text-amber-300"
            class="rounded-md px-3 py-1.5 text-sm hover:bg-slate-800"
            >Busca</a
          >
          <a
            routerLink="/favorites"
            routerLinkActive="bg-slate-800 text-amber-300"
            class="rounded-md px-3 py-1.5 text-sm hover:bg-slate-800"
          >
            Favoritos
            <!-- Estado global reativo: computed do FavoritesStore -->
            @if (favorites.count() > 0) {
              <span class="ml-1 rounded-full bg-amber-500 px-1.5 text-xs font-bold text-slate-900">
                {{ favorites.count() }}
              </span>
            }
          </a>
          <a
            routerLink="/forms"
            routerLinkActive="bg-slate-800 text-amber-300"
            class="rounded-md px-3 py-1.5 text-sm hover:bg-slate-800"
            >Forms</a
          >
        </div>
      </nav>

      <!-- As páginas (lazy) são renderizadas aqui -->
      <main class="mx-auto max-w-5xl px-4 py-8">
        <router-outlet />
      </main>
    </div>
  `,
})
export class App {
  protected readonly favorites = inject(FavoritesStore);
}
