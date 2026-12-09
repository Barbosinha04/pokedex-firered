// Modelo: transforma a resposta "crua" da PokéAPI num objeto simples para a tela.

const FIRERED_GENERATION = 3

// Nomes que a API escreve diferente do jogo
const DISPLAY_NAMES = {
  "nidoran-f": "Nidoran ♀",
  "nidoran-m": "Nidoran ♂",
  "mr-mime": "Mr. Mime",
  farfetchd: "Farfetch'd",
}

const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9 }

function displayName(apiName) {
  return DISPLAY_NAMES[apiName] ?? apiName.charAt(0).toUpperCase() + apiName.slice(1)
}

function idFromUrl(url) {
  return Number(url.split("/").filter(Boolean).pop())
}

// A API devolve os tipos ATUAIS. Alguns mudaram depois do FireRed
// (ex.: Clefairy virou Fada na geração 6). "past_types" guarda os tipos antigos.
function fireRedTypes(pokemon) {
  const past = (pokemon.past_types ?? [])
    .map((entry) => ({
      generation: ROMAN[entry.generation.name.replace("generation-", "")],
      types: entry.types,
    }))
    .filter((entry) => entry.generation >= FIRERED_GENERATION)
    .sort((a, b) => a.generation - b.generation)[0]

  const types = past ? past.types : pokemon.types
  return types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name)
}

function fireRedDescription(species) {
  const entries = species.flavor_text_entries.filter((e) => e.language.name === "en")
  const entry =
    entries.find((e) => e.version.name === "firered") ??
    entries.find((e) => e.version.name === "leafgreen") ??
    entries[0]
  return entry ? entry.flavor_text.replace(/[\f\n\r]+/g, " ") : ""
}

class Pokemon {
  constructor(pokemon, species) {
    const sprites = pokemon.sprites
    this.id = pokemon.id
    this.name = displayName(pokemon.name)
    this.types = fireRedTypes(pokemon)
    this.mainType = this.types[0]
    this.image =
      sprites.other?.["official-artwork"]?.front_default ??
      sprites.other?.dream_world?.front_default ??
      sprites.front_default
    // sprite pixelado do próprio FireRed/LeafGreen
    this.fireRedSprite =
      sprites.versions?.["generation-iii"]?.["firered-leafgreen"]?.front_default ?? sprites.front_default
    this.height = pokemon.height / 10 // decímetros -> metros
    this.weight = pokemon.weight / 10 // hectogramas -> kg
    this.abilities = pokemon.abilities.map((a) => ({
      name: a.ability.name.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" "),
      hidden: a.is_hidden,
    }))
    this.stats = pokemon.stats.map((s) => ({ name: s.stat.name, value: s.base_stat }))
    // gender_rate: -1 = sem gênero; 0..8 = chance de ser fêmea em oitavos
    this.genderRate = species.gender_rate
    this.captureRate = species.capture_rate
    this.description = fireRedDescription(species)
    this.evolutionChainUrl = species.evolution_chain.url
  }

  get number() {
    return `#${String(this.id).padStart(3, "0")}`
  }

  get femalePercent() {
    return this.genderRate < 0 ? null : (this.genderRate / 8) * 100
  }
}
