# Pokédex Kanto · FireRed

**▶ Acesse online: https://barbosinha04.github.io/pokedex-firered/**

Pokédex dos **151 Pokémon de Kanto** como aparecem em **FireRed & LeafGreen**, feita com **HTML, CSS e JavaScript puro** e dados buscados **em tempo real** na [PokéAPI](https://pokeapi.co).

Projeto de estudo que nasceu no curso de JavaScript da DIO e foi expandido.

## Funcionalidades

- 📜 **Carregar mais**: a lista mostra 10 Pokémon por vez, até completar os 151
- 🎨 **Cor por tipo**: cada card tem a cor do tipo principal e cada tipo aparece com sua cor e o nome em português (Fogo, Água, Planta…)
- ♂♀ **Gênero colorido**: azul para macho, rosa para fêmea e cinza para sem gênero, com a porcentagem exata nos detalhes
- 🔎 **Busca** por nome ou número (`pikachu`, `25` ou `#025`)
- 🏷️ **Filtro por tipo**: a barra de tipos também serve de legenda
- 📋 **Detalhes** ao clicar em um card:
  - arte oficial e o **sprite pixelado do FireRed**
  - descrição da Pokédex do FireRed
  - altura, peso e taxa de captura
  - habilidades
  - status base com barras
  - linha evolutiva clicável
  - navegação com ‹ › ou com as setas do teclado
- 🔗 **Link direto**: `.../#25` já abre o Pikachu
- 📱 Layout responsivo, do celular ao desktop

### Fiel ao FireRed

A PokéAPI devolve os tipos **atuais**, e alguns mudaram depois do FireRed. Clefairy e Clefable, por exemplo, viraram Fada na 6ª geração. O projeto usa o campo `past_types` para mostrar os tipos **como eram no jogo**. Por isso o tipo Fada não aparece na lista de tipos.

## Como rodar no seu computador

Não precisa instalar nada. Basta servir a pasta com qualquer servidor estático:

```bash
git clone https://github.com/Barbosinha04/pokedex-firered.git
cd pokedex-firered

# com Python
python -m http.server 8000
# ou com Node
npx serve .
```

Depois abra **http://localhost:8000**.

> Abrir o `index.html` com dois cliques também funciona na maioria dos navegadores, mas um servidor local é o jeito mais confiável.

## Estrutura

```
pokedex-firered/
├── index.html            # estrutura da página
├── style.css             # visual (cores por tipo, cards, modal)
└── js/
    ├── pokemon-model.js  # transforma a resposta da API num objeto Pokemon
    ├── poke-api.js       # chamadas à PokéAPI (com cache)
    └── main.js           # lista, "Carregar mais", busca, filtros e detalhes
```

## Como funciona

1. `poke-api.js` busca `/pokemon/{id}` (tipos, imagens, status) e `/pokemon-species/{id}` (gênero, descrição, evolução) em paralelo, usando `Promise.all`.
2. `pokemon-model.js` junta as duas respostas numa classe `Pokemon` só com o que a tela usa.
3. `main.js` mostra os cards de 10 em 10. O botão **Carregar mais** busca o próximo lote.
4. Um cache guarda cada resposta, então reabrir um Pokémon não faz uma nova requisição.

## Créditos

- Dados e imagens: [PokéAPI](https://pokeapi.co) ([sprites](https://github.com/PokeAPI/sprites))
- Projeto de estudo, sem fins comerciais. Pokémon e seus nomes são marcas da Nintendo, Game Freak e Creatures.
