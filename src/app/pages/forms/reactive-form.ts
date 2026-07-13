/**
 * ============================================================================
 * PÁGINA /forms/reactive — Reactive Forms clássico (FormGroup + Validators)
 * ============================================================================
 *
 * A abordagem consagrada, baseada em classes e Observables:
 *
 *   - `NonNullableFormBuilder`: cria um FormGroup TIPADO cujos controles
 *     nunca ficam null após reset() — o TypeScript conhece a forma exata
 *     de `getRawValue()`;
 *   - `Validators.*`: validação síncrona declarada junto do controle;
 *   - O template liga tudo com `[formGroup]` + `formControlName`
 *     (por isso o import de ReactiveFormsModule);
 *   - `statusChanges` é um OBSERVABLE — reactive forms são RxJS por
 *     dentro. Convertemos para signal com `toSignal` para exibir o status
 *     no template sem subscribe manual (mais um exemplo de interop).
 *
 * Compare cada bloco com o equivalente em signal-form.ts.
 *
 * Doc: https://angular.dev/guide/forms/reactive-forms
 * ============================================================================
 */
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { JsonPipe } from '@angular/common';

@Component({
  selector: 'app-reactive-form',
  imports: [ReactiveFormsModule, JsonPipe],
  template: `
    <div class="grid gap-8 md:grid-cols-2">
      <!-- [formGroup] conecta o <form> ao modelo; (ngSubmit) trata o submit -->
      <form
        [formGroup]="form"
        (ngSubmit)="onSubmit()"
        class="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-6"
        novalidate
      >
        <h2 class="font-semibold">Cadastro de Treinador (reactive)</h2>

        <div>
          <label class="mb-1 block text-sm text-slate-300" for="r-name">Nome</label>
          <input
            id="r-name"
            formControlName="name"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-amber-500"
          />
          <!-- Erros: só depois de touched/dirty, para não gritar de cara -->
          @if (showErrors('name')) {
            @if (form.controls.name.hasError('required')) {
              <p class="mt-1 text-xs text-red-400">Nome é obrigatório.</p>
            }
            @if (form.controls.name.hasError('minlength')) {
              <p class="mt-1 text-xs text-red-400">Nome precisa de pelo menos 3 letras.</p>
            }
          }
        </div>

        <div>
          <label class="mb-1 block text-sm text-slate-300" for="r-email">E-mail</label>
          <input
            id="r-email"
            type="email"
            formControlName="email"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-amber-500"
          />
          @if (showErrors('email')) {
            @if (form.controls.email.hasError('required')) {
              <p class="mt-1 text-xs text-red-400">E-mail é obrigatório.</p>
            }
            @if (form.controls.email.hasError('email')) {
              <p class="mt-1 text-xs text-red-400">Digite um e-mail válido.</p>
            }
          }
        </div>

        <div>
          <label class="mb-1 block text-sm text-slate-300" for="r-region">Região</label>
          <select
            id="r-region"
            formControlName="region"
            class="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 outline-none focus:border-amber-500"
          >
            <option value="" disabled>Escolha…</option>
            @for (region of regions; track region) {
              <option [value]="region">{{ region }}</option>
            }
          </select>
          @if (showErrors('region') && form.controls.region.hasError('required')) {
            <p class="mt-1 text-xs text-red-400">Escolha uma região.</p>
          }
        </div>

        <label class="flex items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" formControlName="acceptTerms" class="accent-amber-500" />
          Aceito os termos da Liga Pokémon
        </label>
        @if (showErrors('acceptTerms') && form.controls.acceptTerms.hasError('required')) {
          <p class="-mt-2 text-xs text-red-400">Você precisa aceitar os termos.</p>
        }

        <button
          type="submit"
          [disabled]="form.invalid"
          class="rounded-lg bg-amber-500 px-4 py-2 font-semibold text-slate-900 hover:bg-amber-400 disabled:opacity-40"
        >
          Cadastrar
        </button>
      </form>

      <!-- Painel de inspeção: o estado do form "por dentro" -->
      <aside class="space-y-4 text-sm">
        <div class="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <h3 class="mb-2 font-semibold text-slate-300">Estado do formulário</h3>
          <p class="text-slate-400">
            status (via statusChanges → toSignal):
            <span
              class="font-mono"
              [class.text-green-400]="status() === 'VALID'"
              [class.text-red-400]="status() === 'INVALID'"
              >{{ status() }}</span
            >
          </p>
          <pre class="mt-2 overflow-x-auto text-xs text-slate-500">{{ form.getRawValue() | json }}</pre>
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
export class ReactiveFormPage {
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly regions = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh'];

  /** FormGroup tipado: [valorInicial, validators]. */
  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    region: ['', Validators.required],
    acceptTerms: [false, Validators.requiredTrue],
  });

  /**
   * INTEROP: statusChanges é Observable → toSignal deixa o status legível
   * no template sem subscribe. `initialValue` cobre o gap até a 1ª emissão
   * (statusChanges só emite quando o status MUDA).
   */
  protected readonly status = toSignal(this.form.statusChanges, {
    initialValue: this.form.status,
  });

  /** Resultado do "envio" (aqui só exibimos; num app real seria um POST). */
  protected readonly submitted = signal<ReturnType<typeof this.form.getRawValue> | null>(null);

  protected showErrors(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      // Marca tudo como touched para os erros aparecerem de uma vez.
      this.form.markAllAsTouched();
      return;
    }
    this.submitted.set(this.form.getRawValue());
  }
}
