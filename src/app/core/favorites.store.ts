/**
 * ============================================================================
 * SIGNAL STORE — estado global compartilhado, sem NgRx
 * ============================================================================
 *
 * O padrão (o mesmo do exercício 03-signal-store):
 *
 *   1. Estado PRIVADO e gravável:      `_items = signal(...)`
 *   2. Exposição SOMENTE-LEITURA:      `items = _items.asReadonly()`
 *   3. Seletores derivados:            `computed()` (count, isEmpty)
 *   4. Mutação SÓ por métodos públicos (toggle, clear) — sempre imutável
 *      (`update` devolve um array NOVO; a igualdade referencial é o que
 *      dispara a notificação dos consumidores).
 *   5. Efeitos colaterais em `effect()` — aqui, persistir no localStorage.
 *
 * Por ser `providedIn: 'root'`, é um singleton: a Pokédex, o detalhe, a
 * página de favoritos e o badge da navbar leem TODOS o mesmo estado — quando
 * um `toggle()` acontece em qualquer lugar, tudo re-renderiza sozinho.
 * É exatamente o papel que um NgRx cumpriria, com fração da cerimônia.
 *
 * Doc: https://angular.dev/guide/signals
 * ============================================================================
 */
import { Injectable, computed, effect, signal } from '@angular/core';
import { PokemonSummary } from './pokemon.model';

const STORAGE_KEY = 'example-app.favorites';

/** Hidrata o estado inicial a partir do localStorage (F5 não perde nada). */
function loadFromStorage(): PokemonSummary[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return []; // JSON corrompido → começa vazio, sem quebrar o app
  }
}

@Injectable({ providedIn: 'root' })
export class FavoritesStore {
  /** (1) Fonte da verdade — privada. Ninguém de fora consegue `.set()`. */
  private readonly _items = signal<PokemonSummary[]>(loadFromStorage());

  /** (2) Visão pública somente-leitura do estado. */
  readonly items = this._items.asReadonly();

  /** (3) Seletores derivados — memoizados, recalculam só quando `items` muda. */
  readonly count = computed(() => this.items().length);
  readonly isEmpty = computed(() => this.count() === 0);

  constructor() {
    /**
     * (5) EFFECT: side-effect reativo. Lê `items()` → vira dependência →
     * roda de novo a cada mutação, persistindo o estado.
     *
     * Regra de ouro: effect NUNCA para derivar estado (isso é `computed`),
     * só para efeitos "para fora" do grafo reativo (storage, DOM, log...).
     *
     * Nota: como o store é root-provided, o constructor roda em injection
     * context — por isso `effect()` pode ser chamado aqui diretamente.
     */
    effect(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items()));
    });
  }

  /**
   * Consulta pontual. Como lê `items()` por dentro, qualquer template que
   * chame `store.has(...)` se torna reativo a mudanças nos favoritos.
   */
  has(name: string): boolean {
    return this.items().some((p) => p.name === name);
  }

  /** (4) Mutação imutável: filter/spread produzem um array NOVO. */
  toggle(pokemon: PokemonSummary): void {
    this._items.update((items) =>
      this.has(pokemon.name)
        ? items.filter((p) => p.name !== pokemon.name)
        : [...items, pokemon],
    );
  }

  clear(): void {
    this._items.set([]);
  }
}
