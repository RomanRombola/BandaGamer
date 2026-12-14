@AGENTS.md

# Arquitectura estándar de juegos AltoVicio (AltoVicio SDK, V16)

Guía para futuras sesiones. Las reglas generales del repo están en `AGENTS.md` (importado arriba) y el reparto
de tareas en `TAREAS.md`. Esta sección describe cómo se arma **un juego nuevo** de mesa o casual con el
AltoVicio SDK. Ejemplos completos: `pages/games/cuatro-en-linea.html`, `ludo.html` y `generala.html`.

> Los juegos viejos del BG Kit (`juego-local-N.html`) siguen con su protocolo `bg-hello` / `bg-score` / `bg-buy`
> (ver AGENTS.md). Conviven con este: el portal elige el puente según `av: true` en `js/games-data.js`.

## 1. Un juego = un archivo
- Un solo `.html` autocontenido en **`pages/games/`** (la carpeta de juegos del sitio, junto a Ahorcado
  `juego-local-40.html` y Ajedrez HD `juego-local-37.html`), con HTML + CSS + JS vanilla, sin dependencias externas.
- `body { height: 100dvh; touch-action: manipulation; }`, pensado primero para celular en vertical (390×844).
- **100% offline:** Solo y Mismo Celular (2 a 4 jugadores) no usan la red. Sumá el archivo a `PRECARGA` en `sw.js`.
- Fuentes `Outfit` / `Plus Jakarta Sans` (con `system-ui` de respaldo), sin Orbitron, sin scanlines.
  Gráficos dibujados con CSS/SVG/canvas (los dados llevan puntos de verdad, no el emoji 🎲).
- `?preview=1`: el juego se juega solo (bots contra bots), sin sonido y sin barra superior. Lo usa el catálogo.
- Los comentarios `// [CLAUDE-HOOK]` marcan dónde va el acabado visual (partículas, rebotes, carteles).
  Se completan sin tocar las reglas del juego ni el objeto `AltoVicioSDK`.

## 2. Alta en el catálogo (`js/games-data.js`)
```js
{ id:"game-0NN", nombre:"…", embed_url:"games/mi-juego.html", tipo:"local", av:true, multi:true, movil:true,
  modos:[{ id:"victorias", nombre:"Victorias" }],
  cosmeticos:{ skin:[{ id:"classic", nombre:"Clásico", precio:0, colores:["#…","#…"] }, …],
               dice:[{ id:"default", nombre:"Dado blanco", precio:0, colores:["#fff","#000"] }, …] } }
```
- `av: true` activa el puente `js/av-portal.js` en el visor (`pages/juego.html`).
- Los `id` de `cosmeticos` tienen que coincidir con los temas del `AltoVicioSDK` del juego. El primero de cada
  lista (precio 0) es el que viene puesto.
- Miniatura en `assets/thumbs/hd-game-0NN.svg` (400×225).

## 3. Protocolo `postMessage` (juego ↔ portal)
Todos los mensajes son objetos `{ type, … }`. El juego solo le habla a `window.parent`.

| Mensaje | Sentido | Datos | Qué hace |
|---|---|---|---|
| `AV_MATCH_END` | juego → portal | `payload: { gameId, mode, playersCount, result }` | Fin de partida. `mode`: `'ranked' \| 'local' \| 'solo' \| 'solo_hard' \| 'solo_easy'`; `result`: `'win' \| 'loss' \| 'draw'` (desde el punto de vista del jugador de ese celular; en Local, `win` si alguien ganó). El portal premia según `ECONOMY_MODE`. **El juego nunca suma monedas ni XP.** |
| `AV_EXIT_GAME` | juego → portal | — | El jugador tocó "Salir": el portal cierra la sala y vuelve al lobby. |
| `AV_EQUIP_SKIN` | portal → juego | `skinId` | Cambia el tablero en vivo (vista previa de la tienda). |
| `AV_EQUIP_DICE` | portal → juego | `diceId` | Cambia los dados en vivo. |
| `AV_FIND_MATCH` | juego → portal | `gameId, playersCount` | Pide partida Ranked. |
| `AV_CANCEL_MATCH` | juego → portal | — | Cancela la búsqueda. |
| `AV_MATCH_STATUS` | portal → juego | `text` | "Buscando rivales… 1/4". |
| `AV_ROOM_READY` | portal → juego | `seat, playersCount, names[]` | Sala completa. `seat` es el asiento absoluto (0 empieza); `names[seat]` es `"Vos"`. |
| `AV_MATCH_ERROR` | portal → juego | `message` | Sin conexión, sin Firebase, etc. |
| `AV_PEER_STATUS` | portal → juego | `seat, online, left` | Un rival se desconectó, volvió o abandonó. |
| `AV_SEND_MOVE` → `AV_REMOTE_MOVE` | juego → portal → rivales | `col` (0-6) o `tokenIdx` (0-3) | Jugada. |
| `AV_SEND_ROLL` → `AV_REMOTE_ROLL` | ídem | `value` (1-6) | Tirada de dado (la tira quien tiene el turno y la manda). |
| `AV_SEND_STATE` → `AV_REMOTE_STATE` | ídem | `state` (objeto JSON, < 20 KB) | Estado completo (Generala). |

- Cosméticos equipados también por URL: el visor abre el juego con `?skin=…&dice=…`.
- El portal valida cada `AV_SEND_*` (enteros en rango, tamaño del estado) antes de guardarlo y otra vez al recibirlo.
- **Asientos absolutos:** todos ven el mismo tablero. El jugador del asiento N usa el color / la columna N;
  los demás son `isRemote`. Así las jugadas se aplican igual en todos los celulares.
- Las jugadas que llegan mientras el juego está animando se encolan (ver `drainRemote()` en Ludo).

## 4. Economía (`js/storage.js` → `ALTOVICIO_CONFIG`)
- `ECONOMY_MODE: "LAUNCH_BOOST"` (activo): VicioCoins por cada partida en cualquier modo
  (victoria 30, empate 15, derrota 10; Ranked ×1,5), hasta 30 partidas con premio por día.
- `ECONOMY_MODE: "PLATO_DAILY"`: VicioCoins solo por ganar Ranked (60 c/u, tope 3 por día). Solo y Local dan XP y
  estadísticas. Para cambiar de etapa se edita **solo esa línea**.
- Todo pasa por `Storage.premiarPartidaAV(juegoId, {mode, result})` (una transacción). Guarda
  `usuario.stats_juegos[juegoId]`, el récord `victorias` para el ranking del juego y el progreso del día
  (`usuario.diario.av_*`), que muestra el widget del lobby (`widgetEconomia()` en `js/main.js`).

## 5. Tienda de tableros y dados
- Botón "Personalizar" del visor (`js/av-portal.js`): primer toque = vista previa en la partida, segundo = compra.
- Compra: `Storage.comprarItemJuego(juegoId, "skin_<id>" | "dice_<id>", precio)` → `usuario.items_juegos[juegoId]`
  (lo mismo que `bg-buy`). Equipar: `Storage.equiparItemJuego(juegoId, "skin" | "dice", id)` → `usuario.equipo_juegos[juegoId]`.

## 6. Salas online (`/rooms/{roomId}` en Realtime Database)
- Emparejamiento: transacción en `/avMatch/{juegoId}_{jugadores}` (`{room, by, t, libres}`). El primero crea la sala
  y espera; los siguientes toman un asiento cada uno.
- `/rooms/{roomId}`: `{ gameId, n, host, status: waiting|playing|done, players/{uid}: {seat, name, online, left}, ev/{push}: {by, seat, t, d, at} }`.
- Identidad: Google o anónima (`signInAnonymously`), igual que Impostor (AGENTS.md §7). Reglas en
  `firebase/database.rules.json` (`avMatch`, `rooms`): cada uno escribe solo su jugador y sus eventos.
- `onDisconnect()` marca `online:false`; al reconectar (`.info/connected`, o al volver a abrir la app) vuelve a `true`
  y los eventos pendientes llegan solos.

## 7. App (Play Store)
- `manifest.webmanifest` (standalone, íconos 192/512 y maskable) y `sw.js` (shell y `pages/games/` con
  "primero la caché" y actualización en segundo plano). Para TWA / Capacitor ver `TAREAS.md` (A11).

## 8. Cómo probar en local
```bash
python3 -m http.server 8765
```
- Abrí `http://localhost:8765/pages/juego.html?id=game-060` (o 061, 062). Solo y Mismo Celular andan sin Firebase.
- Ranked: emuladores (AGENTS.md §6) y dos navegadores; los dos tocan "Online Ranked".
- Sin conexión: cargá el lobby una vez, poné el navegador offline (DevTools → Network → Offline) y abrí un juego.
- El sitio se publica con GitHub Pages desde `main`. Las reglas de Firebase se publican a mano en la consola.
