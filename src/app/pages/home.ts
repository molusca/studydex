/**
 * ============================================================================
 * PÁGINA / (home) — mapa do app + demo mínima de signal/computed/effect
 * ============================================================================
 *
 * A home serve de índice: cada card diz QUAL conceito a rota demonstra e em
 * QUAL arquivo olhar. E traz o trio fundamental em miniatura:
 *
 *   - `signal`   → estado gravável (o contador);
 *   - `computed` → DERIVAÇÃO de estado: lazy, memoizado, recalcula só
 *                  quando as dependências mudam. Se dá para calcular a
 *                  partir de outro estado, é computed — nunca effect;
 *   - `effect`   → efeito COLATERAL reativo, para o mundo FORA do grafo
 *                  (aqui: document.title — olhe a aba do navegador ao
 *                  clicar). Nunca use effect para setar outro signal.
 *
 * Doc: https://angular.dev/guide/signals
 * ============================================================================
 */
import { Component, computed, effect, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface ConceptCard {
  route: string;
  title: string;
  concepts: string;
  file: string;
}

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <section class="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h1 class="text-3xl font-bold">PokeDex de Estudo</h1>
      <p class="mt-2 max-w-2xl text-slate-400">
        Cada rota deste app demonstra um conceito do Angular moderno. Use os cards abaixo como
        índice — o arquivo indicado contém um cabeçalho explicando o conceito em detalhe.
      </p>

      <!-- ── Demo: signal / computed / effect ─────────────────────────── -->
      <div class="mt-6 flex flex-wrap items-center gap-4 rounded-xl bg-slate-950 p-4">
        <button
          class="rounded-md bg-amber-500 px-4 py-1.5 font-semibold text-slate-900 hover:bg-amber-400"
          (click)="clicks.update((c) => c + 1)"
        >
          Capturar! 🔴
        </button>
        <span class="text-sm text-slate-300">
          <!-- signal lido no template: mudou → só este trecho re-renderiza -->
          Capturas: <strong>{{ clicks() }}</strong>
        </span>
        <span class="text-sm text-slate-400">
          <!-- computed derivado -->
          Nível de treinador: <strong>{{ level() }}</strong>
        </span>
        <span class="text-xs text-slate-500">
          (o effect atualiza o título da aba do navegador — confira!)
        </span>
      </div>
    </section>

    <!-- ── Índice de conceitos ──────────────────────────────────────────── -->
    <section class="mt-8 grid gap-4 sm:grid-cols-2">
      @for (card of cards; track card.route) {
        <a
          [routerLink]="card.route"
          class="rounded-xl border border-slate-800 bg-slate-900 p-4 transition hover:border-amber-500/50"
        >
          <h2 class="font-semibold text-amber-300">{{ card.title }}</h2>
          <p class="mt-1 text-sm text-slate-400">{{ card.concepts }}</p>
          <code class="mt-2 block text-xs text-slate-500">{{ card.file }}</code>
        </a>
      }
    </section>
  `,
})
export class HomePage {
  /** signal: estado gravável. `.update()` deriva do valor anterior. */
  protected readonly clicks = signal(0);

  /** computed: derivação pura — nunca setamos `level`, ele "acontece". */
  protected readonly level = computed(() => Math.floor(this.clicks() / 5) + 1);

  constructor() {
    /**
     * effect: lê `clicks()` → registra a dependência → roda de novo a cada
     * clique. Side-effect visível: o título da aba muda.
     */
    effect(() => {
      document.title = `PokeDex de Estudo (${this.clicks()} capturas)`;
    });
  }

  protected readonly cards: ConceptCard[] = [
    {
      route: '/pokemon',
      title: 'Pokédex — httpResource',
      concepts: 'httpResource com URL reativa, parse, isLoading/error/reload + linkedSignal na paginação.',
      file: 'pages/pokemon-list.ts',
    },
    {
      route: '/search',
      title: 'Busca — interop signals ⇄ RxJS',
      concepts: 'toObservable → debounceTime/distinctUntilChanged/switchMap/catchError → toSignal.',
      file: 'pages/search.ts',
    },
    {
      route: '/favorites',
      title: 'Favoritos — signal store',
      concepts: 'Estado global com signal privado + asReadonly + computed + effect (localStorage). Sem NgRx.',
      file: 'core/favorites.store.ts + pages/favorites.ts',
    },
    {
      route: '/forms/reactive',
      title: 'Forms — reactive clássico',
      concepts: 'FormGroup tipado, Validators, statusChanges (que é um Observable!).',
      file: 'pages/forms/reactive-form.ts',
    },
    {
      route: '/forms/signal',
      title: 'Forms — signal forms',
      concepts: 'form() + [formField] + validators declarativos de @angular/forms/signals.',
      file: 'pages/forms/signal-form.ts',
    },
    {
      route: '/pokemon/pikachu',
      title: 'Detalhe — HttpClient + toSignal',
      concepts: 'Service com HttpClient, paramMap → switchMap → toSignal, catchError interno.',
      file: 'core/pokemon.service.ts + pages/pokemon-detail.ts',
    },
  ];
}
