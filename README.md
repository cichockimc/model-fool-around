# model-fool-around

Zabawy z modelami. Ten sam brief, różne modele, wynik obok siebie na GitHub Pages.

Strona: https://cichockimc.github.io/model-fool-around/

## Runda 1: slither-lite

Brief: [BRIEF.md](BRIEF.md)

| Wersja | Model | Rola |
|---|---|---|
| [opus/](opus/) | Claude Opus 5.5 | implementacja |
| [reviews/fable-on-opus.md](reviews/fable-on-opus.md) | Claude Fable 5.2 | review (senior) |

Kolejne modele do porównania: Sonnet, Codex.

## Struktura

- `index.html` — lista wersji
- `<model>/index.html` — jedna samodzielna implementacja, bez builda i zależności
- `BRIEF.md` — prompt, który dostaje każdy model
