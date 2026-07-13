/**
 * ============================================================================
 * PÁGINA /search — o ciclo COMPLETO de interop: signal → RxJS → signal
 * ============================================================================
 *
 * Debounce é o exemplo canônico de por que RxJS continua relevante no mundo
 * dos signals: signals representam ESTADO (valor atual), enquanto RxJS
 * modela EVENTOS AO LONGO DO TEMPO (esperar 300ms, descartar duplicados,
 * cancelar o que ficou obsoleto). O padrão é ir para o mundo RxJS, operar,
 * e voltar:
 *
 *   term (signal)
 *     └─ toObservable ──► Observable
 *           map              → normaliza (trim/lowercase)
 *           debounceTime     → espera 300ms de silêncio na digitação
 *           distinctUntilChanged → ignora se o termo não mudou de fato
 *           switchMap        → troca para a busca; cancela a anterior
 *           catchError       → erro vira lista vazia, stream sobrevive
 *     ┌─ toSignal ◄──── Observable
 *   results (signal) → consumido direto no template
 *
 * Sem nenhum subscribe manual: toSignal assina e desassina sozinho.
 *
 * Doc: https://angular.dev/ecosystem/rxjs-interop
 * ============================================================================
 */
import { Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { PokemonService } from '../core/pokemon.service';
import { PokemonSummary } from '../core/pokemon.model';

@Component({
  selector: 'app-search',
  imports: [RouterLink],
  template: `
    <h1 class="text-2xl font-bold">Busca</h1>
    <p class="mb-4 text-sm text-slate-400">
      Digite rápido e observe: os resultados só atualizam 300ms após você parar (debounce).
    </p>

    <!--
      Binding manual [value] + (input) — a versão explícita do que o
      ngModel/formField fazem por baixo. O signal "term" é a fonte da
      verdade; o evento do DOM só escreve nele.
    -->
    <input
      type="search"
      placeholder="ex.: pika, char, bulba…"
      class="w-full max-w-md rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 outline-none focus:border-amber-500"
      [value]="term()"
      (input)="term.set($any($event.target).value)"
    />

    <section class="mt-6">
      @if (results().length > 0) {
        <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          @for (p of results(); track p.id) {
            <li
              class="rounded-xl border border-slate-800 bg-slate-900 p-3 text-center hover:border-amber-500/50"
            >
              <a [routerLink]="['/pokemon', p.name]">
                <img [src]="p.spriteUrl" [alt]="p.name" class="mx-auto h-16 w-16" loading="lazy" />
                <span class="text-sm capitalize">{{ p.name }}</span>
              </a>
            </li>
          }
        </ul>
      } @else if (term().trim().length >= 2) {
        <p class="text-slate-400">Nenhum pokémon encontrado para "{{ term() }}".</p>
      } @else {
        <p class="text-slate-500">Digite pelo menos 2 letras para buscar.</p>
      }
    </section>
  `,
})
export class SearchPage {
  private readonly pokemonService = inject(PokemonService);

  /** Fonte da verdade da UI — um signal comum, gravado pelo (input). */
  protected readonly term = signal('');

  /**
   * signal → toObservable → operadores de tempo → toSignal → signal.
   * `initialValue` evita o estado undefined antes da primeira emissão.
   *
   * (toObservable/toSignal precisam de injection context — por isso a
   * inicialização acontece aqui no field, não dentro de um método.)
   */
  protected readonly results = toSignal(
    toObservable(this.term).pipe(
      map((t) => t.trim().toLowerCase()),
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((t) =>
        t.length < 2
          ? of([]) // termo curto → nem consulta o service
          : this.pokemonService.search(t).pipe(catchError(() => of([]))),
      ),
    ),
    { initialValue: [] as PokemonSummary[] },
  );
}
