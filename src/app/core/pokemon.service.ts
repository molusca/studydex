/**
 * ============================================================================
 * SERVICE — HttpClient + RxJS (boas práticas)
 * ============================================================================
 *
 * CONCEITOS demonstrados aqui:
 *
 *   1. SERVICE como fronteira HTTP: componentes NUNCA chamam HttpClient
 *      direto. O service centraliza URLs, tipagem e transformação — a UI só
 *      conhece os tipos do domínio (PokemonDetail, PokemonSummary).
 *
 *   2. `inject()` em vez de constructor injection — o padrão atual.
 *
 *   3. `providedIn: 'root'` → singleton tree-shakable: uma instância única
 *      para o app inteiro, sem precisar registrar em `providers`.
 *
 *   4. RxJS "puro": `map` (transformação), `shareReplay` (cache/multicast).
 *      Os operadores de FLUXO DE UI (debounce, switchMap, catchError) ficam
 *      em quem consome (pages/search.ts) — o service não decide política de
 *      erro nem de timing da UI.
 *
 * QUANDO usar HttpClient+service em vez de httpResource?
 *   - httpResource → GET declarativo amarrado a signals (ver pokemon-list.ts)
 *   - HttpClient   → fluxos compostos (encadear, cachear, disparar sob
 *                    demanda, POST/PUT/DELETE)
 * ============================================================================
 */
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, shareReplay } from 'rxjs';
import {
  PokemonDetail,
  PokemonSummary,
  parsePokemonDetail,
  parsePokemonPage,
} from './pokemon.model';

@Injectable({ providedIn: 'root' })
export class PokemonService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'https://pokeapi.co/api/v2';

  /**
   * Lista completa de nomes (a PokeAPI não tem endpoint de busca textual,
   * então buscamos o índice UMA vez e filtramos no cliente).
   *
   * `shareReplay(1)` é o ponto-chave: sem ele, CADA `subscribe` (cada busca
   * digitada!) refaria o GET. Com ele, o primeiro subscribe dispara a
   * request e os demais recebem o valor cacheado — confira na aba Network:
   * só existe UMA chamada a /pokemon?limit=2000.
   */
  private readonly allPokemon$: Observable<PokemonSummary[]> = this.http
    .get<unknown>(`${this.baseUrl}/pokemon?limit=2000`)
    .pipe(
      map((raw) => parsePokemonPage(raw).items),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

  /**
   * Detalhe de um pokémon. Repare: `get<unknown>` + `map(parse...)` — não
   * mentimos para o compilador com `get<PokemonDetail>` (o generic do
   * HttpClient é só um cast, não valida nada em runtime).
   */
  getPokemon(name: string): Observable<PokemonDetail> {
    return this.http
      .get<unknown>(`${this.baseUrl}/pokemon/${name.toLowerCase()}`)
      .pipe(map(parsePokemonDetail));
  }

  /**
   * Busca por substring sobre o índice cacheado.
   * Erros NÃO são tratados aqui de propósito: quem consome decide o que
   * mostrar (ver o `catchError` em pages/search.ts).
   */
  search(term: string): Observable<PokemonSummary[]> {
    const query = term.trim().toLowerCase();
    return this.allPokemon$.pipe(
      map((all) => all.filter((p) => p.name.includes(query)).slice(0, 24)),
    );
  }
}
