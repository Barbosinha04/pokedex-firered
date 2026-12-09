// Tela: lista com "Carregar mais" (10 em 10), busca, filtro por tipo e detalhes.

const PAGE_SIZE = 10

// Cada tipo com o nome em português e sua cor
const TYPES = {
  normal: { label: "Normal", color: "#A8A77A" },
  fire: { label: "Fogo", color: "#EE8130" },
  water: { label: "Água", color: "#6390F0" },
  electric: { label: "Elétrico", color: "#F7D02C" },
  grass: { label: "Planta", color: "#7AC74C" },
  ice: { label: "Gelo", color: "#96D9D6" },
  fighting: { label: "Lutador", color: "#C22E28" },
  poison: { label: "Venenoso", color: "#A33EA1" },
  ground: { label: "Terra", color: "#E2BF65" },
  flying: { label: "Voador", color: "#A98FF3" },
  psychic: { label: "Psíquico", color: "#F95587" },
  bug: { label: "Inseto", color: "#A6B91A" },
  rock: { label: "Pedra", color: "#B6A136" },
  ghost: { label: "Fantasma", color: "#735797" },
  dragon: { label: "Dragão", color: "#6F35FC" },
  steel: { label: "Aço", color: "#B7B7CE" },
  dark: { label: "Sombrio", color: "#705746" },
  fairy: { label: "Fada", color: "#D685AD" },
}

// Tipos que aparecem nos 151 de Kanto com a tipagem do FireRed
const KANTO_TYPES = [
  "normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison",
  "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "steel",
]

const STAT_LABELS = {
  hp: "HP",
  attack: "Ataque",
  defense: "Defesa",
  "special-attack": "Atq. Esp.",
  "special-defense": "Def. Esp.",
  speed: "Velocidade",
}

const pokemonList = document.getElementById("pokemonList")
const loadMoreButton = document.getElementById("loadMoreButton")
const statusText = document.getElementById("status")
const searchInput = document.getElementById("search")
const typeFilters = document.getElementById("typeFilters")
const details = document.getElementById("details")
const detailsContent = document.getElementById("detailsContent")

const state = {
  allNames: [], // [{id, name}] dos 151
  ids: [], // ids que passam nos filtros, em ordem
  shown: 0, // quantos já estão na tela
  type: null,
  query: "",
  version: 0, // muda a cada filtro novo; respostas antigas são ignoradas
  openId: null,
}

// ---------- Utilidades ----------

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])
}

// Tipos de cor clara usam texto escuro para continuar legível
const LIGHT_TYPES = new Set(["electric", "ice", "ground", "steel"])

function typeStyle(type) {
  return `--type-color:${TYPES[type].color};--type-ink:${LIGHT_TYPES.has(type) ? "#1f2328" : "#ffffff"}`
}

const numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 })

function typeChip(type) {
  return `<li class="type" style="${typeStyle(type)}">${TYPES[type].label}</li>`
}

function genderIcons(pokemon) {
  if (pokemon.genderRate < 0) {
    return `<span class="gender none" title="Sem gênero">∅</span>`
  }
  let html = ""
  if (pokemon.genderRate < 8) html += `<span class="gender male" title="Pode ser macho">♂</span>`
  if (pokemon.genderRate > 0) html += `<span class="gender female" title="Pode ser fêmea">♀</span>`
  return html
}

// ---------- Lista ----------

function pokemonCard(pokemon) {
  return `
    <li class="pokemon" style="${typeStyle(pokemon.mainType)}">
      <button class="card" type="button" data-id="${pokemon.id}" aria-label="Ver detalhes de ${escapeHtml(pokemon.name)}">
        <span class="number">${pokemon.number}</span>
        <span class="name">${escapeHtml(pokemon.name)}</span>
        <div class="detail">
          <ol class="types">${pokemon.types.map(typeChip).join("")}</ol>
          <img src="${pokemon.image}" alt="${escapeHtml(pokemon.name)}" loading="lazy">
        </div>
        <span class="genders">${genderIcons(pokemon)}</span>
      </button>
    </li>`
}

function skeletonCards(count) {
  return Array.from({ length: count }, () => `<li class="pokemon skeleton" aria-hidden="true"></li>`).join("")
}

function updateStatus() {
  const total = state.ids.length
  if (total === 0) {
    statusText.textContent = "Nenhum Pokémon encontrado com esses filtros."
  } else {
    const typeText = state.type ? ` do tipo ${TYPES[state.type].label}` : ""
    statusText.textContent = `Mostrando ${state.shown} de ${total} Pokémon${typeText}.`
  }
  loadMoreButton.hidden = state.shown >= total
}

async function loadPokemonItens() {
  const version = state.version
  const ids = state.ids.slice(state.shown, state.shown + PAGE_SIZE)
  if (ids.length === 0) return updateStatus()

  loadMoreButton.disabled = true
  loadMoreButton.textContent = "Carregando..."
  pokemonList.insertAdjacentHTML("beforeend", skeletonCards(ids.length))

  const results = await Promise.allSettled(ids.map((id) => pokeApi.getPokemon(id)))
  if (version !== state.version) return // filtro mudou enquanto carregava

  pokemonList.querySelectorAll(".skeleton").forEach((el) => el.remove())
  const loaded = results.filter((r) => r.status === "fulfilled").map((r) => r.value)
  pokemonList.insertAdjacentHTML("beforeend", loaded.map(pokemonCard).join(""))
  state.shown += ids.length

  loadMoreButton.disabled = false
  loadMoreButton.textContent = "Carregar mais"
  updateStatus()

  if (loaded.length < ids.length) {
    statusText.textContent += " Alguns não carregaram. Verifique sua internet."
  }
}

// Recalcula a lista de ids conforme tipo e busca, e recomeça a paginação
async function applyFilters() {
  const version = ++state.version
  pokemonList.innerHTML = ""
  state.shown = 0
  statusText.textContent = "Buscando..."
  loadMoreButton.hidden = true

  try {
    let ids = state.type
      ? await pokeApi.getIdsByType(state.type)
      : state.allNames.map((p) => p.id)

    const query = state.query.trim().toLowerCase().replace(/^#/, "")
    if (query) {
      const matching = new Set(
        state.allNames
          .filter((p) => p.name.toLowerCase().includes(query) || String(p.id) === String(Number(query)))
          .map((p) => p.id)
      )
      ids = ids.filter((id) => matching.has(id))
    }

    if (version !== state.version) return
    state.ids = ids
    await loadPokemonItens()
  } catch (error) {
    if (version !== state.version) return
    statusText.innerHTML = `Não foi possível falar com a PokéAPI. <button class="retry" type="button">Tentar de novo</button>`
    statusText.querySelector(".retry").addEventListener("click", applyFilters)
  }
}

// ---------- Filtros ----------

function renderTypeFilters() {
  const all = `<button class="type-filter all is-active" type="button" data-type="">Todos</button>`
  const chips = KANTO_TYPES.map(
    (type) =>
      `<button class="type-filter" type="button" data-type="${type}" style="${typeStyle(type)}">${TYPES[type].label}</button>`
  ).join("")
  typeFilters.innerHTML = all + chips
}

typeFilters.addEventListener("click", (event) => {
  const button = event.target.closest(".type-filter")
  if (!button) return
  typeFilters.querySelectorAll(".type-filter").forEach((b) => b.classList.toggle("is-active", b === button))
  state.type = button.dataset.type || null
  applyFilters()
})

let searchTimer
searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    state.query = searchInput.value
    applyFilters()
  }, 250)
})

loadMoreButton.addEventListener("click", loadPokemonItens)

// ---------- Detalhes ----------

function genderBlock(pokemon) {
  const female = pokemon.femalePercent
  if (female === null) {
    return `<div class="gender-bar none"><span style="width:100%">∅ Sem gênero</span></div>`
  }
  const male = 100 - female
  const fmt = (v) => `${numberFormat.format(v)}%`
  return `
    <div class="gender-bar">
      ${male > 0 ? `<span class="male" style="width:${male}%">♂ ${fmt(male)}</span>` : ""}
      ${female > 0 ? `<span class="female" style="width:${female}%">♀ ${fmt(female)}</span>` : ""}
    </div>`
}

function statsBlock(pokemon) {
  const total = pokemon.stats.reduce((sum, s) => sum + s.value, 0)
  const rows = pokemon.stats
    .map((s) => {
      const level = s.value >= 100 ? "high" : s.value >= 60 ? "mid" : "low"
      return `
        <div class="stat">
          <span class="stat-name">${STAT_LABELS[s.name] ?? s.name}</span>
          <span class="stat-value">${s.value}</span>
          <span class="stat-bar"><span class="${level}" style="width:${Math.min(100, (s.value / 180) * 100)}%"></span></span>
        </div>`
    })
    .join("")
  return `${rows}<div class="stat total"><span class="stat-name">Total</span><span class="stat-value">${total}</span><span></span></div>`
}

function evolutionBlock(stages, currentId) {
  if (stages.flat().length <= 1) return `<p class="muted">Este Pokémon não evolui.</p>`
  return `<div class="evolution">${stages
    .map(
      (stage) =>
        `<div class="evo-stage">${stage
          .map(
            (p) => `
              <button class="evo ${p.id === currentId ? "is-current" : ""}" type="button" data-id="${p.id}">
                <img src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${p.id}.png" alt="" loading="lazy">
                <span>${escapeHtml(p.name)}</span>
              </button>`
          )
          .join("")}</div>`
    )
    .join(`<span class="evo-arrow" aria-hidden="true">→</span>`)}</div>`
}

async function openDetails(id) {
  state.openId = id
  history.replaceState(null, "", `#${id}`) // link compartilhável: .../#25 abre o Pikachu
  detailsContent.innerHTML = `<div class="details-loading">Carregando...</div>`
  if (!details.open) details.showModal()

  try {
    const pokemon = await pokeApi.getPokemon(id)
    const stages = await pokeApi.getEvolutionStages(pokemon.evolutionChainUrl)
    if (state.openId !== id) return

    const color = TYPES[pokemon.mainType].color
    const abilities = pokemon.abilities
      .map((a) => `<li>${escapeHtml(a.name)}${a.hidden ? ` <small>(oculta, não existe no FireRed)</small>` : ""}</li>`)
      .join("")

    detailsContent.innerHTML = `
      <header class="details-head" style="${typeStyle(pokemon.mainType)}">
        <div class="details-nav">
          <button class="icon-btn" type="button" data-nav="-1" ${id === 1 ? "disabled" : ""} aria-label="Anterior">‹</button>
          <button class="icon-btn" type="button" data-close aria-label="Fechar">✕</button>
          <button class="icon-btn" type="button" data-nav="1" ${id === TOTAL_POKEMON ? "disabled" : ""} aria-label="Próximo">›</button>
        </div>
        <span class="number">${pokemon.number}</span>
        <h2 id="detailsName">${escapeHtml(pokemon.name)}</h2>
        <ol class="types">${pokemon.types.map(typeChip).join("")}</ol>
        <img class="artwork" src="${pokemon.image}" alt="${escapeHtml(pokemon.name)}">
      </header>

      <div class="details-body">
        <section>
          <div class="sprite-row">
            <img class="sprite" src="${pokemon.fireRedSprite}" alt="Sprite de ${escapeHtml(pokemon.name)} no FireRed">
            <p class="description">${escapeHtml(pokemon.description)}</p>
          </div>
          <small class="muted">Sprite e descrição da Pokédex do FireRed (texto original em inglês).</small>
        </section>

        <section class="facts">
          <div><span>Altura</span><strong>${numberFormat.format(pokemon.height)} m</strong></div>
          <div><span>Peso</span><strong>${numberFormat.format(pokemon.weight)} kg</strong></div>
          <div><span>Captura</span><strong>${pokemon.captureRate}/255</strong></div>
        </section>

        <section>
          <h3>Gênero</h3>
          ${genderBlock(pokemon)}
        </section>

        <section>
          <h3>Habilidades</h3>
          <ul class="abilities">${abilities}</ul>
        </section>

        <section>
          <h3>Status base</h3>
          <div class="stats" style="--type-color:${color}">${statsBlock(pokemon)}</div>
        </section>

        <section>
          <h3>Evolução</h3>
          ${evolutionBlock(stages, pokemon.id)}
        </section>
      </div>`
  } catch (error) {
    detailsContent.innerHTML = `
      <div class="details-loading">
        Não foi possível carregar.
        <button class="retry" type="button" data-retry="${id}">Tentar de novo</button>
        <button class="retry" type="button" data-close>Fechar</button>
      </div>`
  }
}

pokemonList.addEventListener("click", (event) => {
  const card = event.target.closest(".card")
  if (card) openDetails(Number(card.dataset.id))
})

details.addEventListener("click", (event) => {
  if (event.target === details || event.target.closest("[data-close]")) return details.close()
  const nav = event.target.closest("[data-nav]")
  if (nav) return openDetails(state.openId + Number(nav.dataset.nav))
  const evo = event.target.closest(".evo")
  if (evo) return openDetails(Number(evo.dataset.id))
  const retry = event.target.closest("[data-retry]")
  if (retry) openDetails(Number(retry.dataset.retry))
})

details.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft" && state.openId > 1) openDetails(state.openId - 1)
  if (event.key === "ArrowRight" && state.openId < TOTAL_POKEMON) openDetails(state.openId + 1)
})

details.addEventListener("close", () => {
  state.openId = null
  history.replaceState(null, "", location.pathname + location.search)
})

// ---------- Início ----------

async function start() {
  renderTypeFilters()
  statusText.textContent = "Conectando à PokéAPI..."
  try {
    state.allNames = await pokeApi.getAllNames()
    const linkedId = Number(location.hash.slice(1))
    if (Number.isInteger(linkedId) && linkedId >= 1 && linkedId <= TOTAL_POKEMON) openDetails(linkedId)
    await applyFilters()
  } catch (error) {
    statusText.innerHTML = `Não foi possível falar com a PokéAPI. <button class="retry" type="button">Tentar de novo</button>`
    statusText.querySelector(".retry").addEventListener("click", start)
  }
}

start()
