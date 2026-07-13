/**
 * ============================================================================
 * CONFIG — bootstrap standalone (sem NgModule)
 * ============================================================================
 *
 * Desde o Angular 22 o app é ZONELESS POR PADRÃO: o zone.js nem faz parte
 * das dependências e não é preciso chamar `provideZonelessChangeDetection()`
 * (compare com os exercícios 01–04, em v21, onde o provider era explícito).
 * A change detection é disparada pelos próprios signals — mais um motivo
 * para o estado do app viver em signals.
 * ============================================================================
 */
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withFetch } from '@angular/common/http';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    // Loga erros não tratados (inclusive de effects) no console.
    provideBrowserGlobalErrorListeners(),

    // withComponentInputBinding(): parâmetros de rota (ex.: :name) são
    // automaticamente ligados a `input()` de mesmo nome no componente.
    provideRouter(routes, withComponentInputBinding()),

    // Habilita HttpClient (e, por consequência, httpResource) no app todo.
    // withFetch(): usa a Fetch API por baixo em vez de XMLHttpRequest.
    provideHttpClient(withFetch()),
  ],
};
