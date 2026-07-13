# PokeDex de Estudo — Angular 22

App de referência que consolida os conceitos dos exercícios `01`–`04` (e vai além) num app **completo e funcional**, consumindo a [PokeAPI](https://pokeapi.co). Cada arquivo tem um cabeçalho explicando **em detalhe** o conceito que demonstra — este README é o índice.

## Como rodar

```bash
npm install
npm start          # http://localhost:4200
npm run build      # build de produção
```

## Mapa: conceito → rota → arquivo

| Conceito | Rota | Arquivo |
|---|---|---|
| **Lazy loading** (`loadComponent` + `loadChildren`) | todas | `src/app/app.routes.ts` |
| **signal / computed / effect** (o trio fundamental) | `/` | `src/app/pages/home.ts` |
| **httpResource** (GET declarativo: URL reativa, `parse`, `isLoading/error/hasValue/reload`) | `/pokemon` | `src/app/pages/pokemon-list.ts` |
| **linkedSignal** (gravável + reseta quando a fonte muda) | `/pokemon` | `src/app/pages/pokemon-list.ts` |
| **HttpClient + boas práticas** (service como fronteira, `get<unknown>` + parse, `shareReplay`) | — | `src/app/core/pokemon.service.ts` |
| **toSignal** (RxJS → signal; `paramMap` → `switchMap` → `catchError`) | `/pokemon/:name` | `src/app/pages/pokemon-detail.ts` |
| **toObservable** + pipeline RxJS (`debounceTime`, `distinctUntilChanged`, `switchMap`) | `/search` | `src/app/pages/search.ts` |
| **Signal store** (signal privado + `asReadonly` + computed + effect/localStorage) | `/favorites` | `src/app/core/favorites.store.ts` |
| **Reactive Forms** (FormGroup tipado, `Validators`, `statusChanges`) | `/forms/reactive` | `src/app/pages/forms/reactive-form.ts` |
| **Signal Forms** (`form()`, `[formField]`, `required/email/minLength/validate`) | `/forms/signal` | `src/app/pages/forms/signal-form.ts` |
| **Rotas filhas / outlet aninhado** | `/forms` | `src/app/pages/forms/forms.routes.ts` |
| **input() de parâmetro de rota** (`withComponentInputBinding`) | `/pokemon/:name` | `src/app/app.config.ts` + `pokemon-detail.ts` |
| **Validação da fronteira HTTP** (funções `parse*`) | — | `src/app/core/pokemon.model.ts` |
| **Tailwind CSS v4** | todas | `.postcssrc.json` + `src/styles.css` |

## Coisas para experimentar rodando

1. **Aba Network + navegação**: cada rota baixa seu próprio `chunk-*.js` (lazy loading em ação).
2. **`/pokemon`**: mude o "por página" — a página volta para 1 (`linkedSignal`) e a request refaz sozinha (URL reativa do `httpResource`). O botão ↻ chama `reload()`.
3. **`/search`**: digite rápido — os resultados só atualizam 300ms depois que você para (`debounceTime`). E repare: a request a `/pokemon?limit=2000` acontece **uma única vez** (`shareReplay`).
4. **`/pokemon/:name`**: navegue entre pokémons — o `switchMap` descarta respostas obsoletas. Um nome inválido na URL cai no `catchError` (estado `null`).
5. **Favoritos**: favorite em qualquer página, veja o badge da navbar atualizar (estado global via signal store) e dê **F5** — o `effect()` persistiu tudo no localStorage.
6. **Home**: clique em "Capturar!" e olhe o **título da aba do navegador** (side-effect do `effect`).
7. **`/forms/signal`**: digite e veja o JSON do `model()` mudar a cada tecla — two-way de verdade entre input e signal.

## Notas sobre o Angular 22 (vs. os exercícios em v21)

- **Zoneless é o padrão** — `zone.js` nem é instalado; não existe mais `provideZonelessChangeDetection()` no `app.config.ts`.
- **Signal Forms estável** — `@angular/forms/signals` (`form()` + diretiva `FormField`). Os exercícios v21 anotavam "no signal forms" no escopo; aqui eles entram.
- **Tailwind v4** — `ng add tailwindcss` cria só `.postcssrc.json` + `@import 'tailwindcss'`. Sem `tailwind.config.js`, sem `@tailwind base/components/utilities` (isso era v3).

## Decisões de projeto (o "porquê")

- **Componentes single-file com template inline**, seguindo o padrão dos exercícios — bom para material de estudo (conceito + template no mesmo scroll).
- **`httpResource` só na listagem, HttpClient+service no resto**: de propósito, para marcar a fronteira de uso de cada um (GET declarativo amarrado a signals vs. fluxos compostos/cacheados).
- **Busca filtra no cliente**: a PokeAPI não tem endpoint de busca textual; buscamos o índice uma vez (`shareReplay`) e filtramos. Com uma API de busca real, o mesmo `switchMap` cancelaria as requests obsoletas.
- **Sem NgRx**: o `FavoritesStore` mostra que, para apps deste porte, um service com signals cobre estado global com fração da cerimônia.
