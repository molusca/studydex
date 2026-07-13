/**
 * ============================================================================
 * PÁGINA /pokemon — httpResource + linkedSignal
 * ============================================================================
 *
 * `httpResource` é o jeito DECLARATIVO de fazer GET: você descreve a URL em
 * função de signals e o Angular cuida do resto:
 *
 *   - A URL é uma função reativa: quando `page()` ou `pageSize()` mudam,
 *     o resource REFAZ a request sozinho (e CANCELA a anterior em voo);
 *   - Estados prontos: `isLoading()`, `error()`, `hasValue()`, `value()`;
 *   - `reload()` refaz a request atual (botão "Recarregar");
 *   - `parse` valida/transforma o JSON cru (ver core/pokemon.model.ts) —
 *     se lançar, o resource entra em `error()` em vez de propagar lixo.
 *
 * `linkedSignal` resolve um problema clássico de paginação: `page` precisa
 * ser GRAVÁVEL (botões próximo/anterior escrevem nele), mas também precisa
 * RESETAR quando `pageSize` muda (senão você fica na página 40 de um total
 * que agora só tem 10 páginas). Um `computed` não é gravável; um `signal`
 * comum não reseta. `linkedSignal` é os dois.
 *
 * QUANDO usar httpResource vs HttpClient+service? httpResource é para GET
 * amarrado a estado reativo (este caso). Para fluxos compostos, cache
 * manual ou mutações (POST/PUT), use service + HttpClient (ver
 * core/pokemon.service.ts e pages/pokemon-detail.ts).
 *
 * Doc: https://angular.dev/guide/http/http-resource
 *      https://angular.dev/guide/signals/linked-signal
 * ============================================================================
 */
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { FavoritesStore } from '../core/favorites.store';
import { parsePokemonPage } from '../core/pokemon.model';

@Component({
  selector: 'app-pokemon-list',
  imports: [RouterLink],
  template: `
    <header class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold">Pokédex</h1>
        <p class="text-sm text-slate-400">
          httpResource com URL reativa — mude a página ou o tamanho e observe a aba Network.
        </p>
      </div>

      <div class="flex items-center gap-3">
        <label class="text-sm text-slate-400">
          Por página:
          <!-- Escrever em pageSize dispara: linkedSignal reseta page → URL muda → refetch -->
          <select
            class="ml-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1"
            [value]="pageSize()"
            (change)="onPageSizeChange($event)"
          >
            <option [value]="12">12</option>
            <option [value]="24">24</option>
            <option [value]="48">48</option>
          </select>
        </label>

        <!-- reload(): refaz a request ATUAL, sem mudar nenhum parâmetro -->
        <button
          class="rounded-md border border-slate-700 px-3 py-1 text-sm hover:bg-slate-800"
          (click)="pokemons.reload()"
        >
          ↻ Recarregar
        </button>
      </div>
    </header>

    <!--
      O trio de estados do resource. A ordem importa: hasValue() faz o
      narrowing do tipo (dentro do @if, value() não é mais undefined).
    -->
    @if (pokemons.hasValue()) {
      <!-- Indicador discreto durante refetch (o valor antigo segue na tela) -->
      @if (pokemons.isLoading()) {
        <p class="mb-2 text-xs text-amber-400">atualizando…</p>
      }

      <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        @for (p of pokemons.value().items; track p.id) {
          <li
            class="group relative rounded-xl border border-slate-800 bg-slate-900 p-3 transition hover:border-amber-500/50"
          >
            <!-- Botão de favorito: mesmo store usado no detalhe e na navbar -->
            <button
              class="absolute right-2 top-2 text-lg"
              [class.opacity-30]="!favorites.has(p.name)"
              (click)="favorites.toggle(p)"
              [attr.aria-label]="'Favoritar ' + p.name"
            >
              ⭐
            </button>

            <a [routerLink]="['/pokemon', p.name]" class="block text-center">
              <img [src]="p.spriteUrl" [alt]="p.name" class="mx-auto h-20 w-20" loading="lazy" />
              <span class="mt-1 block text-sm font-medium capitalize group-hover:text-amber-300">
                {{ p.name }}
              </span>
              <span class="text-xs text-slate-500">#{{ p.id }}</span>
            </a>
          </li>
        } @empty {
          <li class="col-span-full text-slate-400">Nenhum pokémon nesta página.</li>
        }
      </ul>

      <footer class="mt-6 flex items-center justify-center gap-4 text-sm">
        <button
          class="rounded-md border border-slate-700 px-3 py-1 hover:bg-slate-800 disabled:opacity-30"
          [disabled]="page() === 0"
          (click)="page.update((p) => p - 1)"
        >
          ← Anterior
        </button>
        <span class="text-slate-400">página {{ page() + 1 }} de {{ totalPages() }}</span>
        <button
          class="rounded-md border border-slate-700 px-3 py-1 hover:bg-slate-800 disabled:opacity-30"
          [disabled]="page() + 1 >= totalPages()"
          (click)="page.update((p) => p + 1)"
        >
          Próxima →
        </button>
      </footer>
    } @else if (pokemons.error()) {
      <div class="rounded-xl border border-red-900 bg-red-950/50 p-6 text-center">
        <p class="font-medium text-red-300">Não foi possível carregar a Pokédex.</p>
        <button
          class="mt-3 rounded-md border border-red-700 px-3 py-1 text-sm hover:bg-red-900"
          (click)="pokemons.reload()"
        >
          Tentar de novo
        </button>
      </div>
    } @else {
      <p class="animate-pulse text-slate-400">Carregando pokémons…</p>
    }
  `,
})
export class PokemonListPage {
  protected readonly favorites = inject(FavoritesStore);

  /** Estado da UI como signals — são eles que "dirigem" o httpResource. */
  protected readonly pageSize = signal(24);

  /**
   * linkedSignal: gravável como um signal (os botões fazem `page.update()`),
   * mas re-derivado quando a fonte muda (pageSize muda → volta para 0).
   */
  protected readonly page = linkedSignal({
    source: this.pageSize,
    computation: () => 0,
  });

  /**
   * A função da URL lê page() e pageSize() → eles viram dependências.
   * Qualquer mudança neles refaz a request automaticamente.
   */
  protected readonly pokemons = httpResource(
    () =>
      `https://pokeapi.co/api/v2/pokemon?limit=${this.pageSize()}&offset=${
        this.page() * this.pageSize()
      }`,
    { parse: parsePokemonPage }, // valida o JSON cru → PokemonPage tipado
  );

  /** Derivação clássica com computed — recalcula só quando as deps mudam. */
  protected readonly totalPages = computed(() =>
    this.pokemons.hasValue() ? Math.ceil(this.pokemons.value().total / this.pageSize()) : 0,
  );

  protected onPageSizeChange(event: Event): void {
    this.pageSize.set(Number((event.target as HTMLSelectElement).value));
  }
}
