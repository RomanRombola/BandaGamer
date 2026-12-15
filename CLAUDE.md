@AGENTS.md

# Arquitectura estándar de juegos AltoVicio (AltoVicio SDK, V17)

Guía para futuras sesiones. Las reglas generales del repo están en `AGENTS.md` (importado arriba) y el reparto
de tareas en `TAREAS.md`. Esta sección describe cómo se arma **un juego nuevo** de mesa o casual con el
AltoVicio SDK. Ejemplos completos: `pages/games/cuatro-en-linea.html`, `ludo.html` y `generala.html`.
Ahorcado (`juego-local-40.html`, BG Kit) y Ajedrez HD (`juego-local-37.html`) también usan el SDK desde V17:
sirven de ejemplo para migrar un juego que ya existe (ver §9).

> Los juegos viejos del BG Kit (`juego-local-N.html`) siguen con su protocolo `bg-hello` / `bg-score` / `bg-buy`
> (ver AGENTS.md). Conviven con este: el portal elige el puente según `av: true` en `js/games-data.js`.

## 1. Un juego = un archivo
- Un solo `.html` autocontenido en **`pages/games/`** (la carpeta de juegos del sitio, junto a Ahorcado
  `juego-local-40.html` y Ajedrez HD `juego-local-37.html`), con HTML + CSS + JS vanilla, sin dependencias externas.
- `body { height: 100dvh; touch-action: manipulation; }`, pensado primero para celular en vertical (390×844).
- **100% offline:** Solo y Mismo Celular (2 a 4 jugadores) no usan la red. Sumá el archivo a `PRECARGA` en `sw.js`.
- Fuentes `Outfit` / `Plus Jakarta Sans` (con `system-ui` de respaldo), sin Orbitron, sin scanlines.
  Gráficos dibujados con CSS/SVG/canvas (los dados llevan puntos de verdad, no el emoji 🎲).
- `?desafio=1`: lo agrega el visor cuando se entra desde un desafío de Social (§6.1). El juego arranca solo el
  Ranked de 2 jugadores (`startGame('ranked')`), sin pasar por el menú.
- `?preview=1`: el juego se juega solo (bots contra bots), sin sonido y sin barra superior. Lo usa el catálogo.
- Los comentarios `// [CLAUDE-HOOK]` marcan dónde va el acabado visual (partículas, rebotes, carteles).
  Se completan sin tocar las reglas del juego ni el objeto `AltoVicioSDK`.
- **Sonido y efectos comunes (V18)**: Cuatro en Línea, Ludo y Generala traen el mismo bloque `AVAudio` (Web Audio, sin archivos),
  copiado en cada juego para que siga siendo un solo archivo. Usalo así:
  - `AltoVicioSDK.sfx('drop' | 'dice' | 'step' | 'six' | 'capture' | 'home' | 'select' | 'turn' | 'score' | 'zero' | 'big' | 'win' | 'lose' | 'draw')`
    respeta el botón de sonido. `AltoVicioSDK.beep()` sigue existiendo, pero usa el mismo motor.
  - `avBanner(texto, color)`: cartel de turno. **En Mismo Celu, mostralo siempre al cambiar de jugador.**
  - `avFinal('win' | 'loss' | 'draw')`: sonido de fin, más confeti y vibración si gana. Va justo antes de `reportMatchEnd`.
  - En `?preview=1` no suena ni se muestra nada de esto.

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
- `cosmeticosNombres: { skin: "Escenario" }` cambia el título de la sección en el panel (por defecto "Tablero" y "Dados").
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
| `AV_ROOM_READY` | portal → juego | `seat, playersCount, names[], seed, privada` | Sala completa. `seat` es el asiento absoluto (0 empieza); `names[seat]` es `"Vos"`. `seed` es un entero igual para todos (Ahorcado sortea con él las mismas palabras); `privada` es `true` en un desafío. |
| `AV_MATCH_ERROR` | portal → juego | `message` | Sin conexión, sin Firebase, etc. |
| `AV_PEER_STATUS` | portal → juego | `seat, online, left` | Un rival se desconectó, volvió o abandonó. |
| `AV_SEND_MOVE` → `AV_REMOTE_MOVE` | juego → portal → rivales | `col` (0-6), `tokenIdx` (0-3) o `move: {fr, fc, tr, tc, promo?}` (0-7, `promo` `q\|r\|b\|n`) | Jugada (Cuatro en Línea, Ludo, Ajedrez). El ajedrez la vuelve a validar contra las jugadas legales. |
| `AV_SEND_ROLL` → `AV_REMOTE_ROLL` | ídem | `value` (1-6) | Tirada de dado (la tira quien tiene el turno y la manda). |
| `AV_SEND_STATE` → `AV_REMOTE_STATE` | ídem | `state` (objeto JSON, < 20 KB) | Estado completo (Generala) o progreso (duelo de Ahorcado: `{score, res, idx, done}`). |

- Cosméticos equipados también por URL: el visor abre el juego con `?skin=…&dice=…`.
- El portal valida cada `AV_SEND_*` (enteros en rango, tamaño del estado) antes de guardarlo y otra vez al recibirlo.
- **Asientos absolutos:** todos ven el mismo tablero. El jugador del asiento N usa el color / la columna N;
  los demás son `isRemote`. Así las jugadas se aplican igual en todos los celulares.
- Las jugadas que llegan mientras el juego está animando se encolan (ver `drainRemote()` en Ludo).
- `AV_PEER_STATUS` con `left: true` después de empezar: el que queda gana (Ajedrez y Ahorcado lo hacen; si el rival
  ya había terminado su duelo, no cuenta como abandono).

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
- **Juegos con tienda propia** (Ajedrez, Ahorcado): los `id` de `cosmeticos.skin` son los mismos que vende el juego con
  `bg-buy`. Lo comprado en un lado vale en el otro: el portal acepta `skin_<id>` o `<id>` en `items_juegos`, y el juego
  también (`loTengo()`). Lo que no está en el panel del portal (piezas y fondos del ajedrez, personajes del ahorcado)
  se compra solo adentro del juego.

## 6. Salas online (`/rooms/{roomId}` en Realtime Database)
- Emparejamiento: transacción en `/avMatch/{juegoId}_{jugadores}` (`{room, by, t, libres}`). El primero crea la sala
  y espera; los siguientes toman un asiento cada uno.
- `/rooms/{roomId}`: `{ gameId, n, host, status: waiting|playing|done, players/{uid}: {seat, name, online, left}, ev/{push}: {by, seat, t, d, at} }`.
- Identidad: Google o anónima (`signInAnonymously`), igual que Impostor (AGENTS.md §7). Reglas en
  `firebase/database.rules.json` (`avMatch`, `rooms`): cada uno escribe solo su jugador y sus eventos.
- `onDisconnect()` marca `online:false`; al reconectar (`.info/connected`, o al volver a abrir la app) vuelve a `true`
  y los eventos pendientes llegan solos.
- Revancha: después de `AV_MATCH_END` la sala queda `done`; el próximo `AV_FIND_MATCH` la suelta y busca otra.

### 6.1 Desafíos desde Social (estilo Plato)
- Botón **"Desafiar"** en la lista de amigos y en la cabecera del chat (`pages/social.html`). Se elige uno de los
  5 juegos de `Social.JUEGOS_DESAFIO` (Ajedrez, Cuatro en Línea, Ludo, Generala, Ahorcado).
- `Social.desafiar(amigoUid, juegoId, nombre)` (`js/social.js`):
  1. crea `/rooms/{push}` = `{ gameId, n: 2, host, status: "waiting", privada: true, invitado, created }`;
  2. manda al chat un mensaje `{ tipo: "desafio", juegoId, roomId, texto }`, que se dibuja como tarjeta con "Unirse";
  3. quien desafía entra directo a `pages/juego.html?id={juegoId}&avroom={roomId}`.
- `js/av-portal.js` ve `?avroom=`: le agrega `?desafio=1` al juego y, cuando el juego pide `AV_FIND_MATCH`, entra a esa
  sala en vez de emparejar (`Rooms.unirsePrivada`). El anfitrión es el asiento 0. Si sale antes de que llegue el amigo,
  solo se borra su lugar y la sala sigue esperando. Sala borrada o ya jugada → `AV_MATCH_ERROR` con un aviso claro.
- La tarjeta solo usa datos validados: el juego sale del catálogo y el `roomId` tiene que tener formato de Firebase.
  El nombre del amigo va con `escHtml()`. No hacen falta reglas nuevas: `rooms` ya deja crear la sala al anfitrión.

## 7. App (Play Store)
- `manifest.webmanifest` (standalone, íconos 192/512 y maskable) y `sw.js` (shell y `pages/games/` con
  "primero la caché" y actualización en segundo plano). Para TWA / Capacitor ver `TAREAS.md` (A11).
- `sw.js` (V17):
  - `CACHE = 'altovicio-vN'`; al activarse borra todas las `altovicio-*` viejas.
  - Solo toca pedidos GET del propio sitio. Firebase (Realtime Database, Auth, Firestore), las APIs de Google y las
    rutas `/__/` de Firebase Hosting no se interceptan ni se guardan nunca (`NUNCA`).
  - Los `.html` se guardan una sola vez, sin query (`?id=`, `?avroom=`, `?skin=`).

## 8. Cómo probar en local
```bash
python3 -m http.server 8765
```
- Abrí `http://localhost:8765/pages/juego.html?id=game-060` (o 061, 062). Solo y Mismo Celular andan sin Firebase.
- Ranked: emuladores (AGENTS.md §6) y dos navegadores; los dos tocan "Online Ranked".
- Sin conexión: cargá el lobby una vez, poné el navegador offline (DevTools → Network → Offline) y abrí un juego.
- Desafíos: dos cuentas de Google de prueba en los emuladores, amigos entre sí; una toca "Desafiar" en Social y la
  otra "Unirse" en la tarjeta del chat.
- El sitio se publica con GitHub Pages desde `main`. Las reglas de Firebase se publican a mano en la consola.

## 9. Migrar un juego que ya existe (Ahorcado y Ajedrez, V17 y V18)
- Agregá un objeto `AltoVicioSDK` con `gameId`, `applySkin(id)` (pasa el tema a variables CSS; si el juego dibuja en
  canvas, que lea esas variables, ver `temaTablero()` / `temaEscenario()`) y `reportMatchEnd({mode, result})`.
- Escuchá `AV_EQUIP_SKIN` y leé `?skin=` al cargar. Botón "Salir" → `AV_EXIT_GAME`.
- `bg-score` se puede seguir mandando para el récord y el ranking por modo: con `av: true` el visor **no** da el
  premio viejo de `bg-score` (solo el de `AV_MATCH_END`), así no se cobra dos veces.
- Online: `AV_FIND_MATCH` y las jugadas con `AV_SEND_*`. Ajedrez conserva además su sala con código (`chessRooms`),
  que paga como `local`.
- V18:
  - Ahorcado: "Duelo 2 jugadores" en el mismo celu (`DueloLocal`). La palabra secreta se escribe en un `<input type="password">`,
    se normaliza (sin tildes, con Ñ, de 3 a 14 letras) y se dibuja en el canvas, nunca con `innerHTML`.
  - Ajedrez: modos "1P vs IA", "2P Mismo Celu" y "Online Ranked". Cada tema nuevo es un tablero (`CATALOGO_AJEDREZ.tableros`,
    y también en `cosmeticos.skin` del catálogo) más unas piezas (`piezas` + `ESTILOS_COLORES`) con el mismo nombre.
