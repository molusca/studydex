/**
 * ============================================================================
 * PÁGINA /pokemon/:name — HttpClient (via service) + toSignal
 * ============================================================================
 *
 * Aqui o dado vem do PokemonService (HttpClient/Observable) e é convertido
 * para signal com `toSignal` — a ponte RxJS → signals.
 *
 * Por que este fluxo e não httpResource?
 *   - O `paramMap` da rota JÁ é um Observable — encadear nele é natural;
 *   - Queremos compor operadores (switchMap + catchError) antes de virar
 *     signal, e reutilizar a lógica de parse que vive no service.
 *
 * Peças do pipeline:
 *   - `switchMap`: se o usuário navegar para outro pokémon antes da
 *     resposta chegar, a request anterior é DESCARTADA (nada de resposta
 *     velha sobrescrevendo a nova — o bug clássico que mergeMap causaria);
 *   - `catchError` DENTRO do switchMap: se ficasse fora, o primeiro erro
 *     MATARIA o stream inteiro e navegações seguintes não funcionariam
 *     mais. Dentro, só a request com problema vira `null`;
 *   - `toSignal`: assina o Observable e expõe o último valor como signal
 *     (e cancela a assinatura sozinho quando o componente morre — é por
 *     isso que não há nenhum `subscribe`/`unsubscribe` manual no app).
 *
 * Convenção de estados neste componente:
 *   undefined = carregando | null = erro | objeto = dado pronto
 *
 * BÔNUS: `name = input.required<string>()` — com withComponentInputBinding
 * (app.config.ts), o Router preenche esse input com o parâmetro `:name`.
 * Usamos para pintar o título imediatamente, antes do HTTP responder.
 *
 * Doc: https://angular.dev/ecosystem/rxjs-interop
 * ============================================================================
 */
import { Component, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { PokemonService } from '../core/pokemon.service';
import { FavoritesStore } from '../core/favorites.store';
import { PokemonDetail, spriteUrl } from '../core/pokemon.model';

@Component({
  selector: 'app-pokemon-detail',
  imports: [RouterLink],
  template: `
    <a routerLink="/pokemon" class="text-sm text-slate-400 hover:text-amber-300">← Pokédex</a>

    <!-- O input de rota já está disponível ANTES do HTTP responder -->
    <h1 class="mt-2 text-3xl font-bold capitalize">{{ name() }}</h1>

    @if (pokemon(); as p) {
      <div class="mt-6 grid gap-8 md:grid-cols-2">
        <div class="rounded-2xl border border-slate-800 bg-slate-900 p-6 text-center">
          <img [src]="p.imageUrl" [alt]="p.name" class="mx-auto h-56 w-56 object-contain" />

          <div class="mt-4 flex justify-center gap-2">
            @for (type of p.types; track type) {
              <span class="rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-wide">
                {{ type }}
              </span>
            }
          </div>

          <p class="mt-3 text-sm text-slate-400">
            #{{ p.id }} · {{ p.heightM }} m · {{ p.weightKg }} kg
          </p>

          <button
            class="mt-4 rounded-md border border-amber-600 px-4 py-1.5 text-sm text-amber-300 hover:bg-amber-950"
            (click)="toggleFavorite(p)"
          >
            {{ favorites.has(p.name) ? '★ Remover dos favoritos' : '☆ Favoritar' }}
          </button>
        </div>

        <div>
          <h2 class="mb-3 font-semibold text-slate-300">Stats base</h2>
          <ul class="space-y-2">
            @for (stat of p.stats; track stat.name) {
              <li>
                <div class="mb-0.5 flex justify-between text-xs text-slate-400">
                  <span class="capitalize">{{ stat.name }}</span>
                  <span>{{ stat.value }}</span>
                </div>
                <div class="h-2 rounded-full bg-slate-800">
                  <div
                    class="h-2 rounded-full bg-amber-500"
                    [style.width.%]="statWidth(stat.value)"
                  ></div>
                </div>
              </li>
            }
          </ul>
        </div>
      </div>
    } @else if (pokemon() === null) {
      <!-- null = o catchError foi acionado (404, rede fora do ar...) -->
      <p class="mt-6 rounded-xl border border-red-900 bg-red-950/50 p-4 text-red-300">
        Pokémon "{{ name() }}" não encontrado.
      </p>
    } @else {
      <!-- undefined = toSignal ainda não recebeu a primeira emissão -->
      <p class="mt-6 animate-pulse text-slate-400">Carregando detalhes…</p>
    }
  `,
})
export class PokemonDetailPage {
  /** Preenchido pelo Router (withComponentInputBinding) com o param :name. */
  readonly name = input.required<string>();

  private readonly route = inject(ActivatedRoute);
  private readonly pokemonService = inject(PokemonService);
  protected readonly favorites = inject(FavoritesStore);

  /**
   * Observable (paramMap) → pipeline RxJS → signal (toSignal).
   * Reagir ao paramMap (e não ler o param uma vez só) importa porque o
   * Angular REUTILIZA o componente ao navegar /pokemon/pikachu → /pokemon/mew.
   */
  protected readonly pokemon = toSignal(
    this.route.paramMap.pipe(
      map((params) => params.get('name')!),
      switchMap((name) =>
        this.pokemonService.getPokemon(name).pipe(
          catchError(() => of(null)), // erro → null, sem matar o stream
        ),
      ),
    ),
  );

  /** Stats vão até ~255; escala para a barra de progresso (cap em 100%). */
  protected statWidth(value: number): number {
    return Math.min(100, (value / 160) * 100);
  }

  protected toggleFavorite(p: PokemonDetail): void {
    // O store trabalha com PokemonSummary — montamos a partir do detalhe.
    this.favorites.toggle({ id: p.id, name: p.name, spriteUrl: spriteUrl(p.id) });
  }
}
