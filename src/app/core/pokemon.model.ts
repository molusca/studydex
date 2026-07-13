/**
 * ============================================================================
 * MODEL — Tipos do domínio + funções de "parse" (validação do JSON cru)
 * ============================================================================
 *
 * CONCEITO: a fronteira HTTP é o único lugar onde dados "não confiáveis"
 * entram no app. A boa prática é converter o JSON cru da API para tipos
 * ESTREITOS do nosso domínio o mais cedo possível — aqui, via funções
 * `parse*`, que:
 *
 *   1. Validam a forma mínima do JSON (se vier algo inesperado, LANÇAM erro);
 *   2. Devolvem apenas os campos que o app realmente usa (nada de carregar
 *      o payload gigante da PokeAPI pelo app inteiro).
 *
 * Essas funções são usadas em DOIS lugares:
 *   - Na opção `parse` do httpResource (pages/pokemon-list.ts) — se o parse
 *     lançar, o resource entra em estado de `error()`;
 *   - No operador `map` do HttpClient (core/pokemon.service.ts).
 *
 * Em apps reais é comum usar Zod aqui (`parse: schema.parse`); fizemos à mão
 * para não adicionar dependência e deixar o mecanismo visível.
 *
 * Doc: https://angular.dev/guide/http/http-resource#response-parsing
 * ============================================================================
 */

/** Item de listagem/busca — só o necessário para renderizar um card. */
export interface PokemonSummary {
  id: number;
  name: string;
  spriteUrl: string;
}

/** Uma página da listagem (a PokeAPI pagina via limit/offset). */
export interface PokemonPage {
  total: number;
  items: PokemonSummary[];
}

export interface PokemonStat {
  name: string;
  value: number;
}

/** Detalhe de um pokémon — versão enxuta do payload enorme da PokeAPI. */
export interface PokemonDetail {
  id: number;
  name: string;
  imageUrl: string;
  heightM: number;
  weightKg: number;
  types: string[];
  stats: PokemonStat[];
}

/** Sprite oficial hospedado pelo próprio projeto PokeAPI (derivado do id). */
export function spriteUrl(id: number): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}

/**
 * A listagem da PokeAPI não traz o id do pokémon, só a URL do detalhe
 * (ex.: ".../api/v2/pokemon/25/"). Extraímos o id do último segmento.
 */
function idFromUrl(url: string): number {
  const match = url.match(/\/(\d+)\/?$/);
  if (!match) throw new Error(`URL de pokémon inesperada: ${url}`);
  return Number(match[1]);
}

/** Valida e converte o JSON cru de GET /pokemon?limit=&offset= */
export function parsePokemonPage(raw: unknown): PokemonPage {
  // Narrowing manual: se a API mudar de forma, falhamos ALTO e CEDO,
  // em vez de deixar um `undefined` se espalhar pela UI.
  const data = raw as { count?: number; results?: { name: string; url: string }[] };
  if (typeof data?.count !== 'number' || !Array.isArray(data.results)) {
    throw new Error('Resposta inesperada da PokeAPI (lista)');
  }
  return {
    total: data.count,
    items: data.results.map((r) => {
      const id = idFromUrl(r.url);
      return { id, name: r.name, spriteUrl: spriteUrl(id) };
    }),
  };
}

/** Valida e converte o JSON cru de GET /pokemon/{name} */
export function parsePokemonDetail(raw: unknown): PokemonDetail {
  const data = raw as {
    id?: number;
    name?: string;
    height?: number; // decímetros (!)
    weight?: number; // hectogramas (!)
    types?: { type: { name: string } }[];
    stats?: { base_stat: number; stat: { name: string } }[];
    sprites?: { other?: { ['official-artwork']?: { front_default?: string } } };
  };
  if (typeof data?.id !== 'number' || typeof data?.name !== 'string') {
    throw new Error('Resposta inesperada da PokeAPI (detalhe)');
  }
  return {
    id: data.id,
    name: data.name,
    // Arte oficial em alta resolução; fallback para o sprite pequeno.
    imageUrl: data.sprites?.other?.['official-artwork']?.front_default ?? spriteUrl(data.id),
    heightM: (data.height ?? 0) / 10,
    weightKg: (data.weight ?? 0) / 10,
    types: (data.types ?? []).map((t) => t.type.name),
    stats: (data.stats ?? []).map((s) => ({ name: s.stat.name, value: s.base_stat })),
  };
}
