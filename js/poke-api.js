// Comunicação com a PokéAPI (https://pokeapi.co). Tudo é buscado em tempo real.

const API_URL = "https://pokeapi.co/api/v2"
const TOTAL_POKEMON = 151 // Pokédex de Kanto (FireRed/LeafGreen)

// Clefairy e Clefable eram tipo Normal no FireRed, mas hoje a API
// lista os dois só no tipo Fada.
const FIRERED_EXTRA_BY_TYPE = { normal: [35, 36] }

const pokeApi = {}

// Cache: cada URL é buscada uma vez só, mesmo que a tela peça de novo
const cache = new Map()

function getJson(url) {
  if (!cache.has(url)) {
    const request = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Erro ${response.status} ao buscar ${url}`)
        return response.json()
      })
      .catch((error) => {
        cache.delete(url) // deixa tentar de novo depois
        throw error
      })
    cache.set(url, request)
  }
  return cache.get(url)
}

// Lista leve com id e nome dos 151 (usada na busca)
pokeApi.getAllNames = async () => {
  const data = await getJson(`${API_URL}/pokemon?limit=${TOTAL_POKEMON}`)
  return data.results.map((p) => ({ id: idFromUrl(p.url), name: displayName(p.name) }))
}

// Ids dos Pokémon de Kanto de um tipo
pokeApi.getIdsByType = async (type) => {
  const data = await getJson(`${API_URL}/type/${type}`)
  const ids = data.pokemon
    .map((p) => idFromUrl(p.pokemon.url))
    .concat(FIRERED_EXTRA_BY_TYPE[type] ?? [])
    .filter((id) => id <= TOTAL_POKEMON)
  return [...new Set(ids)].sort((a, b) => a - b)
}

// Dados completos: /pokemon (tipos, fotos, status) + /pokemon-species (gênero, descrição)
pokeApi.getPokemon = async (id) => {
  const [pokemon, species] = await Promise.all([
    getJson(`${API_URL}/pokemon/${id}`),
    getJson(`${API_URL}/pokemon-species/${id}`),
  ])
  return new Pokemon(pokemon, species)
}

// Linha evolutiva em estágios: [[bulbasaur], [ivysaur], [venusaur]]
pokeApi.getEvolutionStages = async (url) => {
  const data = await getJson(url)
  const stages = []
  const walk = (node, depth) => {
    const id = idFromUrl(node.species.url)
    if (id <= TOTAL_POKEMON) {
      stages[depth] ??= []
      stages[depth].push({ id, name: displayName(node.species.name) })
    }
    node.evolves_to.forEach((next) => walk(next, depth + 1))
  }
  walk(data.chain, 0)
  return stages.filter(Boolean)
}
