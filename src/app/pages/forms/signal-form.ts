/**
 * ============================================================================
 * PÁGINA /forms/signal — Signal Forms (estável no Angular 22)
 * ============================================================================
 *
 * A nova abordagem, onde o MODELO é um signal comum e o form é uma "casca"
 * reativa em volta dele:
 *
 *   - `model = signal({...})`  → a fonte da verdade é SUA, um signal puro;
 *   - `form(model, schema)`    → cria a árvore de campos. O schema declara
 *     as validações por CAMINHO (path.name, path.email...) num lugar só;
 *   - `[formField]`            → a diretiva liga o input ao campo: two-way
 *     (digitou → model atualiza; model.set() → input atualiza) + estados
 *     touched/dirty/valid automáticos;
 *   - `validate()`             → validação customizada: recebe o contexto
 *     do campo e retorna erro ({kind, message}) ou null.
 *
 * A prova do two-way: o JSON do painel ao lado atualiza A CADA TECLA — é o
 * próprio `model()` sendo lido. Nenhum valueChanges/subscribe/getRawValue.
 *
 * Diferenças-chave vs reactive-form.ts:
 *   - estado do campo:  form.controls.name.touched  → trainerForm.name().touched()
 *   - erros:            hasError('required')        → errors() com {kind, message}
 *   - valor:            form.getRawValue()          → model() (o signal, direto)
 *
 * Doc: https://angular.dev/guide/forms/signals
 * ============================================================================
 */
import { Component, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import {
  FormField,
  email,
  form,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';

/** O modelo é uma interface simples — nada de FormControl aqui. */
interface TrainerModel {
  name: string;
  email: string;
  region: string;
  acceptTerms: boolean;
}

@Component({
  selector: 'app-signal-form',
  imports: [FormField, JsonPipe],
  template: `
    <div class="grid gap-8 md:grid-cols-2">
      <form
        (submit)="$event.preventDefault(); onSubmit()"
        class="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6"
        novalidate
      >
        <h2 class="font-semibold">Cadastro de Treinador (signal forms)</h2>

        <div>
          <label class="mb-1 block text-sm text-slate-300" for="s-name">Nome</label>
          <!-- [formField]: two-way com o model + rastreio de touched/valid -->
          <input
            id="s-name"
            [formField]="trainerForm.name"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-amber-500"
          />
          @if (trainerForm.name().touched() && trainerForm.name().invalid()) {
            <!-- errors() já vem com a mensagem definida no schema -->
            @for (error of trainerForm.name().errors(); track error.kind) {
              <p class="mt-1 text-xs text-red-400">{{ error.message }}</p>
            }
          }
        </div>

        <div>
          <label class="mb-1 block text-sm text-slate-300" for="s-email">E-mail</label>
          <input
            id="s-email"
            type="email"
            [formField]="trainerForm.email"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-amber-500"
          />
          @if (trainerForm.email().touched() && trainerForm.email().invalid()) {
            @for (error of trainerForm.email().errors(); track error.kind) {
              <p class="mt-1 text-xs text-red-400">{{ error.message }}</p>
            }
          }
        </div>

        <div>
          <label class="mb-1 block text-sm text-slate-300" for="s-region">Região</label>
          <select
            id="s-region"
            [formField]="trainerForm.region"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-amber-500"
          >
            <option value="" disabled>Escolha…</option>
            @for (region of regions; track region) {
              <option [value]="region">{{ region }}</option>
            }
          </select>
          @if (trainerForm.region().touched() && trainerForm.region().invalid()) {
            @for (error of trainerForm.region().errors(); track error.kind) {
              <p class="mt-1 text-xs text-red-400">{{ error.message }}</p>
            }
          }
        </div>

        <label class="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" [formField]="trainerForm.acceptTerms" class="accent-amber-500" />
          Aceito os termos da Liga Pokémon
        </label>
        @if (trainerForm.acceptTerms().touched() && trainerForm.acceptTerms().invalid()) {
          @for (error of trainerForm.acceptTerms().errors(); track error.kind) {
            <p class="-mt-2 text-xs text-red-400">{{ error.message }}</p>
          }
        }

        <!-- O estado agregado do form: trainerForm() → FieldState da raiz -->
        <button
          type="submit"
          [disabled]="trainerForm().invalid()"
          class="rounded-lg bg-amber-500 px-4 py-2 font-semibold text-slate-900 hover:bg-amber-400 disabled:opacity-40"
        >
          Cadastrar
        </button>
      </form>

      <aside class="space-y-4 text-sm">
        <div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h3 class="mb-2 font-semibold text-slate-300">O model (signal) ao vivo</h3>
          <p class="text-slate-400">
            Digite no formulário — este JSON é o <code>model()</code> sendo lido direto:
          </p>
          <pre class="mt-2 overflow-x-auto text-xs text-slate-500">{{ model() | json }}</pre>
        </div>

        @if (submitted(); as value) {
          <div class="rounded-xl border border-green-900 bg-green-950/40 p-4">
            <h3 class="mb-2 font-semibold text-green-300">Enviado ✓</h3>
            <pre class="overflow-x-auto text-xs text-green-200">{{ value | json }}</pre>
          </div>
        }
      </aside>
    </div>
  `,
})
export class SignalFormPage {
  protected readonly regions = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh'];

  /** A fonte da verdade: um signal seu, que continua utilizável fora do form. */
  protected readonly model = signal<TrainerModel>({
    name: '',
    email: '',
    region: '',
    acceptTerms: false,
  });

  /**
   * O schema recebe um "path" tipado espelhando o modelo. Cada função
   * (required, email, minLength, validate) pendura uma regra num campo.
   * Tudo num lugar só — compare com os Validators espalhados no FormGroup.
   */
  protected readonly trainerForm = form(this.model, (path) => {
    required(path.name, { message: 'Nome é obrigatório.' });
    minLength(path.name, 3, { message: 'Nome precisa de pelo menos 3 letras.' });

    required(path.email, { message: 'E-mail é obrigatório.' });
    email(path.email, { message: 'Digite um e-mail válido.' });

    required(path.region, { message: 'Escolha uma região.' });

    // Validação customizada: erro precisa de um `kind` (id da regra).
    validate(path.acceptTerms, ({ value }) =>
      value() ? null : { kind: 'terms', message: 'Você precisa aceitar os termos.' },
    );
  });

  protected readonly submitted = signal<TrainerModel | null>(null);

  protected onSubmit(): void {
    if (this.trainerForm().invalid()) return;
    // O valor do form É o model — sem getRawValue().
    this.submitted.set(this.model());
  }
}
