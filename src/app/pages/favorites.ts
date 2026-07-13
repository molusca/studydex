/**
 * ============================================================================
 * PÁGINA /favorites — consumindo o signal store
 * ============================================================================
 *
 * Este componente é "burro" de propósito: ZERO estado próprio. Tudo vem do
 * FavoritesStore (core/favorites.store.ts):
 *
 *   - `favorites.items()`  → o estado somente-leitura;
 *   - `favorites.isEmpty()` → seletor computed;
 *   - `favorites.toggle()/clear()` → as únicas portas de mutação.
 *
 * Teste a persistência: favorite alguns pokémons, dê F5 e volte aqui —
 * o effect do store gravou tudo no localStorage.
 * ============================================================================
 */
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FavoritesStore } from '../core/favorites.store';

@Component({
  selector: 'app-favorites',
  imports: [RouterLink],
  template: `
    <header class="mb-6 flex items-end justify-between">
      <div>
        <h1 class="text-2xl font-bold">Favoritos</h1>
        <p class="text-sm text-slate-400">
          {{ favorites.count() }} pokémon(s) — persistidos no localStorage via effect().
        </p>
      </div>

      @if (!favorites.isEmpty()) {
        <button
          class="rounded-md border border-red-800 px-3 py-1 text-sm text-red-300 hover:bg-red-950"
          (click)="favorites.clear()"
        >
          Limpar tudo
        </button>
      }
    </header>

    <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      @for (p of favorites.items(); track p.id) {
        <li
          class="relative rounded-xl border border-slate-800 bg-slate-900 p-3 text-center hover:border-amber-500/50"
        >
          <button
            class="absolute right-2 top-2 text-lg"
            (click)="favorites.toggle(p)"
            [attr.aria-label]="'Remover ' + p.name"
          >
            ⭐
          </button>
          <a [routerLink]="['/pokemon', p.name]">
            <img [src]="p.spriteUrl" [alt]="p.name" class="mx-auto h-20 w-20" loading="lazy" />
            <span class="text-sm capitalize">{{ p.name }}</span>
          </a>
        </li>
      } @empty {
        <!-- @empty: o "else" do @for — sem precisar de um @if em volta -->
        <li class="col-span-full rounded-xl border border-dashed border-slate-800 p-8 text-center">
          <p class="text-slate-400">Nenhum favorito ainda.</p>
          <a routerLink="/pokemon" class="mt-2 inline-block text-sm text-amber-400 hover:underline">
            Explorar a Pokédex →
          </a>
        </li>
      }
    </ul>
  `,
})
export class FavoritesPage {
  protected readonly favorites = inject(FavoritesStore);
}
