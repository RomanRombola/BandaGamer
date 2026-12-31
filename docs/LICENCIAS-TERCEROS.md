# Licencias de terceros

## 90s Games — Prateek (MIT)

Los siguientes juegos de AltoVicio se basan en ideas del proyecto **90s Games**
(<https://github.com/prateek121/90s-games>). En todos los casos el código se
reescribió desde cero sobre el motor de AltoVicio (BG Kit); se conserva el aviso
de la licencia original como pide la MIT.

| Juego en AltoVicio | Archivo | Basado en |
|---|---|---|
| Bodeguero (Sokoban) | `pages/games/juego-local-42.html` | `games/sokoban.html` |
| Salta Rana | `pages/games/juego-local-43.html` | `games/frogger.html` |
| Retro Racer | `pages/games/juego-local-44.html` | `games/retro-racer.html` |
| 8-Bit Quest | `pages/games/juego-local-45.html` | `games/8bit-quest.html` |
| Reacción en Cadena | `pages/games/reaccion-en-cadena.html` (AltoVicio SDK) | `games/chain-reaction.html` |
| Mina de Cristales | `pages/games/mina-de-cristales.html` (AVKit) | `games/crystal-fusion.html` |
| Maratón de Cuentas | `pages/games/maraton-de-cuentas.html` (AVKit) | `games/math-marathon.html` |
| Gran Ola | `pages/games/gran-ola.html` (AVKit) | `games/tidal-wave.html` |
| Enchufados | `pages/games/enchufados.html` (AVKit) | `games/flow-state.html` |

Los niveles de Bodeguero son propios: se generaron por computadora y se verificó con
un solucionador que cada uno tiene solución en la cantidad mínima de empujes indicada.

```
MIT License

Copyright (c) 2026 Prateek

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Mate o Muerte — Alan Buscaglia (MIT)

**Operación 87** (`pages/games/operacion-87.html`) es un juego propio: código, dibujos, música, historia y niveles se hicieron de cero.
De *Mate o Muerte* (<https://github.com/Gentleman-Programming/mate-o-muerte>, MIT, Copyright (c) 2026 Alan Buscaglia) se tomaron solo
ideas de reglas: dos armas a la vez, repetir un arma la mejora y un especial que se carga. No se copió código ni arte.
No se usó nada de los desensamblados de juegos comerciales (no tienen licencia para reutilizarse).

## an-array-of-spanish-words — Zeke Sikelianos (MIT)

**Cinco Letras** (`pages/games/juego-local-9.html`) acepta palabras tomadas del paquete `an-array-of-spanish-words` 2.0.0
(MIT, Copyright (c) 2016 Zeke Sikelianos), filtradas a cinco letras y sumadas a palabras propias. Vale el mismo texto de la licencia MIT de arriba.

## Nombres de juegos clásicos

"Frogger", "Sokoban", "Tetris", "Pac-Man", "Space Invaders" y otros son marcas de
sus dueños. Las mecánicas de juego no tienen dueño, pero conviene que los juegos
nuevos usen nombres propios (como "Salta Rana" o "Bodeguero") y que el nombre del
clásico aparezca solo como referencia ("estilo Frogger").
