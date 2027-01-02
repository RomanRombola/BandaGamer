@AGENTS.md

# Arquitectura estándar de juegos AltoVicio (AltoVicio SDK, V21)

Guía para futuras sesiones. Las reglas generales del repo están en `AGENTS.md` (importado arriba) y el reparto
de tareas en `TAREAS.md`. Esta sección describe cómo se arma **un juego nuevo** de mesa o casual con el
AltoVicio SDK. Ejemplos completos: `pages/games/cuatro-en-linea.html`, `ludo.html` y `generala.html`.
Ahorcado (`juego-local-40.html`, BG Kit) y Ajedrez HD (`juego-local-37.html`) también usan el SDK desde V17:
sirven de ejemplo para migrar un juego que ya existe (ver §9).

## 0. Catálogo de juegos con AltoVicio SDK (V30: 25 juegos)
Todos están en `pages/games/`, tienen Ranked por `/rooms`, se pueden desafiar desde Social y abren sin conexión (`PRECARGA`).

| id | Juego | Archivo | Categoría | Jugadores | Online (mensajes) | Cosméticos (`skin` / otros) |
|---|---|---|---|---|---|---|
| game-051 | Ajedrez HD | `juego-local-37.html` | mesa | 1P, 2P Local, Online | `MOVE` | 9 tableros + piezas (tienda propia) |
| game-054 | Ahorcado | `juego-local-40.html` | palabras | 1P, 2P Local, Online | `STATE` (duelo) | escenarios (tienda propia) |
| game-060 | Cuatro en Línea | `cuatro-en-linea.html` | mesa | 1P (Kermés de 20 puestos), 2P Local, Online | `MOVE` (`col`) | tableros |
| game-061 | Ludo | `ludo.html` | mesa | 1P (Picnic de 20 mesas), 2-4P, Online | `ROLL` + `MOVE` (`tokenIdx`) | tableros, dados |
| game-062 | Generala | `generala.html` | mesa | 1P (ronda de 20 mesas), 2-4P, Online | `STATE` | tableros, dados |
| game-063 | Ocho Loco | `ocho-loco.html` | cartas | 1P (Taller de 20 tiradas), 2-4P, Online | `STATE` (registro de acciones) | tapetes, `card_back` |
| game-064 | Batalla Naval | `batalla-naval.html` | mesa | 1P, 2P Local, Online | `FLEET` + `SHOT` | radares |
| game-065 | Damas | `damas.html` | mesa | 1P, 2P Local, Online | `MOVE` (un salto por mensaje) | tableros |
| game-066 | Tutti Frutti | `tutti-frutti.html` | palabras | 1P, 2-4P, Online | `ANSWERS` | planillas |
| game-067 | 2048 Duelo | `2048.html` | arcade | 1P, 2P Local, Online | `SCORE` | tableros; `rankingSemanal: true` |
| game-068 | 8-Bit Quest | `8bit-quest.html` | accion | 1P, Online | `SCORE` | trajes; `rankingSemanal` |
| game-069 | Chip-Tune Battle | `chip-tune-battle.html` | accion | 1P vs IA, 2P Local, Online | `MOVE` (`accion`, `ronda`) | trajes; `rankingSemanal` |
| game-070 | Titan Clash | `titan-clash.html` | estrategia | 1P, Online | `SCORE` | estilos de torres; `rankingSemanal` |
| game-071 | Retro Racer | `retro-racer.html` | arcade | 1P, Online | `SCORE` | autos; `rankingSemanal` |
| game-072 | Bullet Hell | `bullet-hell.html` | arcade | 1P, Online | `SCORE` | naves y estelas; `rankingSemanal` |
| game-073 | Apex Predator | `apex-predator.html` | accion | 1P, Online | `SCORE` | pieles; `rankingSemanal` |
| game-074 | Rhythm Master | `rhythm-master.html` | arcade | 1P (3 canciones), Online | `SCORE` | temas neón; `rankingSemanal` |
| game-075 | Cyber Breach | `cyber-breach.html` | estrategia | 1P, Online | `SCORE` | temas neón; `rankingSemanal` |
| game-076 | Reacción en Cadena | `reaccion-en-cadena.html` | estrategia | 1P (2 o 4), 2-4P, Online | `MOVE` (`move:{fr,fc,tr,tc}` con `fr=tr`, `fc=tc`) | tableros |
| game-077 | Mina de Cristales | `mina-de-cristales.html` | puzzle | 1P (niveles, contrarreloj, IA), 2P Local, Online | `SCORE` | minas; `rankingSemanal` |
| game-078 | Maratón de Cuentas | `maraton-de-cuentas.html` | puzzle | 1P (maratón, contrarreloj, IA), 2P Local cara a cara, Online | `SCORE` | circuitos; `rankingSemanal` |
| game-079 | Gran Ola | `gran-ola.html` | arcade | 1P (tsunami, contrarreloj, IA), 2P Local cara a cara, Online | `SCORE` | mares; `rankingSemanal` |
| game-080 | Enchufados | `enchufados.html` | puzzle | 1P (apagón, sin reloj, IA), 2P Local cara a cara, Online | `SCORE` | tableros; `rankingSemanal` |
| game-081 | Operación 87 | `operacion-87.html` | accion | 1P (campaña de 4 misiones), 2P Local cooperativo, Online | `SCORE` | uniformes; `rankingSemanal`, `apaisado` |
| game-082 | Fútbol de Chapas | `futbol-chapas.html` | deportes | 1P (IA y difícil), 2P Local, Online | `CHAPAS` | canchas |

- `categoria` de los juegos de mesa y casuales: `mesa`, `cartas`, `palabras`, `puzzle`, `arcade`, `accion` ("Acción & RPG") o `estrategia` (botones del lobby en `index.html`,
  nombres en `ETIQUETAS_CATEGORIA` de `js/main.js`). `jugadores: ["1P", "2P Local" | "2-4P", "Online"]` se muestra en la tarjeta.
- Detalles de cada juego online:
  - **Ocho Loco** (V26.4): el mazo sale de `avRandom(seed)` y viaja `{log, out}`: la lista de acciones públicas en código corto (`J` juega, `R` roba, `P` pasa, `V` sin tiempo;
    ver `aplicar`). **Nunca mandes manos ni mazo.** Todo cambio de estado pasa por `aplicar()`. Si llega un `log` más largo que no continúa el propio, se repite la partida
    desde la semilla. Si un jugador abandona queda `out` y su turno se saltea. (Con la semilla y el código a mano se pueden calcular las manos: la solución de fondo es `PLAN-BACKEND.md`.)
  - **Batalla Naval**: al confirmar, `FLEET {hash}` = SHA-256 de `'av-naval|' + tablero(64 dígitos) + '|' + sal`. Cada disparo:
    `SHOT {r, c}` → el defensor contesta `SHOT {r, c, res(0 agua, 1 tocado, 2 hundido), sunk?}`. Al final cada uno manda
    `FLEET {board, salt}` y el otro comprueba el hash y los resultados que recibió.
  - **Damas**: el asiento 0 juega con blancas; el 1, con negras y el tablero dado vuelta. Cada salto viaja como `MOVE {move:{fr,fc,tr,tc}}`
    y se valida contra las secuencias legales.
  - **Tutti Frutti**: letras con `avRandom(seed)`; `ANSWERS {round, answers:{nombre, animal, pais, color, comida}}`. Al llegar las
    respuestas de otro, al que falta le quedan 5 s. Se puntúa cuando están todas (o el que falta abandonó).
  - **Reacción en Cadena**: tablero de 6×8; la casilla tocada viaja como `MOVE {move:{fr: fila, fc: col, tr: fila, tc: col}}`
    (el formato del ajedrez, sin tocar el portal). Las explosiones van por olas, así todos llegan al mismo tablero.
    30 s por jugada: si se acaba, el juego toca una casilla por vos.
  - **Mina de Cristales**: AVKit (§10) con 6 modos. Cada columna tiene su propio `avRandom` sacado de la semilla: en el Duelo los dos
    arrancan con el mismo tablero y reciben los mismos cristales por columna. Las reglas (`plan`, `caer`, `jugadas`, `valor`) no dibujan
    nada: sirven también para la IA. "Mismo Celu" y "Contra la IA" cierran con `_mostrarFin` + `reportMatchEnd` (`local` / `solo`), sin `score`.
  - **Maratón de Cuentas**: AVKit (§10). `armarCuenta(nivel, rnd)` arma cuenta y opciones sin dibujar; cada cuenta usa `avRandom(semilla + número)`,
    así en el Duelo los dos reciben las mismas. En "Mismo Celu" los dos contestan a la vez, con un panel girado 180° para el de enfrente.
  - **Gran Ola**: AVKit (§10). `crearMar` / `extender` generan los tramos siempre en orden desde la semilla (mismo mar para todos) y
    `paso(mar, surfista, j, apretado)` es toda la física, sin dibujar: la usan los jugadores, la IA (`piloto`) y sirve para simular partidas
    si se tocan los números (`G_LIVIANA`, `G_PESADA`, `velTsunami`).
  - **Enchufados**: AVKit (§10). `armarTablero(n, k, rnd)` corta en `k` cables un recorrido que pasa por todas las casillas, así siempre hay
    solución (`sol`); el tablero número i sale de `avRandom(semilla + i)`. `agarrar` / `avanzar` / `contar` son las reglas, sin dibujar.
  - **Operación 87** (V26): AVKit cargado con `<script src="kit/avkit.js?v=N">` (no pegado: `inyectar-avkit.py` no lo toca). **Al subir el `?v=N`
    hay que cambiarlo también en este archivo** (lo revisa `catalogo.test.js`). Los niveles se arman con `TRAMOS` (altura del suelo por columna,
    plataformas, rayos y enemigos) y `MISIONES`; el duelo baraja tramos con la semilla de la sala. `piloto(p)` juega solo (`?preview=1` y `S.auto = true`
    para simular). `AV_MATCH_END` lleva además `tiempo` y `nivel`. En el duelo morir cuesta tiempo y arma, nunca puntos (el puntaje no puede bajar).
  - **Fútbol de Chapas** (V30): AVKit (§10) con Ranked propio. Cada ronda (formación o jugada) son dos `CHAPAS`: el sello `{ronda, hash, huella}` y, con los dos sellos,
    `{ronda, plan, sal}`. `hash = sellar(asiento, ronda, plan, sal)`. **Nunca mandes el plan antes de tener el sello del rival.** Las reglas y la física están entre `/*REGLAS*/` y
    `/*REGLAS:FIN*/`: solo enteros, nada de `Math.random` ni trigonometría en `Chapas`, y el orden de los choques es parejo para los dos lados. Si cambia cualquier número, subí
    `Chapas.VERSION` y la huella de `estatico/futbol-chapas.test.js` (dos versiones distintas se detectan en la primera ronda y se anula). La jugada se calcula entera al resolver y
    después se reproduce por reloj. Sin `AVReloj`, porque no hay turnos: a los 30 s va lo armado; a los 45 s más, quien no jugó pierde solo y a los 60 s gana el que espera.
    V30.1: si vence el plazo sin haber tocado nada, la jugada viaja con `falta: true`; dos seguidas = abandono (los dos cuentan `S.faltas` con lo que viajó). Una vacía confirmada a mano no es falta.
    La pelota que frena pisando la línea (|y| > `HH - R[0]`) es gol: de ahí el arquero no la podía sacar.
  - **2048 Duelo**: misma semilla para las fichas, 2 minutos. `SCORE {score, done}` cada 1,5 s y al terminar; se decide cuando los dos
    mandan `done`, si el rival abandona, o 20 s después del reloj con su último puntaje.

- **Última Vida** (V31, `juego-local-16.html`, game-030, BG Kit y sin SDK): el tower defense. Las reglas están entre `/*REGLAS*/` y `/*REGLAS:FIN*/`, sin dibujo ni DOM (`TD.crear`, `G.paso(dt)`,
  `TD.bot(G)`), y avisan lo que pasa por `G.ev`. **Si tocás números, corré `estatico/ultima-vida.test.js`**, que juega partidas enteras con el bot. Todo se mide en casillas con el mapa acostado; `P(x, y)`
  lo gira para el celu parado. Mapa nuevo: `MAPAS`, `MUNDOS`, `PISO`, `ADORNO` y su modo `cN` en el catálogo. Enemigo nuevo: `ENEMIGOS` y `MALO`. Torre nueva: `TORRES` y `CABEZA`.
  El récord de campaña es `estrellas × 10.000 + detalle`: de ahí salen las estrellas y los mapas abiertos (`estrellasDe`), así que no cambies esa cuenta. Un solo `bg-score` por partida.

- **Rompeladrillos** (V32, `juego-local-24.html`, game-038, BG Kit): igual que Última Vida, reglas puras entre los marcadores (`RL.crear`, `G.paso`, `RL.bot`). Obras en `ZONAS` (12 casillas de ancho; todo tiene que
  quedar unido a la fila 0 o a un acero, si no se cae al empezar). El récord `obras` es `niveles × 1000 + estrellas` (`formato: "obras"` en el catálogo).
- **Duelo de Paletas** (V33, `juego-local-12.html`, game-026, BG Kit): mesa de tejo. Reglas puras entre los marcadores (`TJ.crear`, `G.paso`, `TJ.ia(G, lado, rival, dt)`), con el lado 1 abajo y el 2 arriba. Vecino nuevo: `RIVALES`,
  `MESAS`, `CARA` y `DICE`. Tiro nuevo: `TIROS` y `tirar()`. El récord `copa` es `vecinos ganados × 1000 + estrellas`; el modo de 2 jugadores no manda `bg-score`.
- **Explota Burbujas** (V34, `juego-local-28.html`, game-042, BG Kit): reglas puras entre los marcadores (`GB.crear`, `G.tirar(ang)`, `G.paso`, `GB.bot`). `G.camino(ang)` da el recorrido y la casilla final: lo usan la mira **y** el tiro, así siempre
  coinciden. `G.efecto()` calcula qué explota y qué cae sin tocar nada. Niveles en `ZONAS` (filas de 11 y 10 intercaladas; letras explicadas arriba del bloque). El récord `recetas` es `niveles × 1000 + estrellas`.
- **Curvas Locas** (V35, `juego-local-26.html`, game-040, BG Kit): reglas puras entre los marcadores (`CL.crear`, `G.paso`, `G.saltar(i)`, `CL.cerebro(id, s)`); cada chico se maneja con `dir` (-1, 0, 1). La tiza se guarda en una grilla de 2 px (`due`, `cuando`)
  y se dibuja aparte, a partir de `G.trazos`. Patio nuevo: `MAPAS`, `GRADOS` y `MUEBLE`. Compañero nuevo: `CHICOS`, `CARA` y `DICE`. Los ids de `COSM` (`cf_*`, `ar_*`) ya están comprados: no se tocan. El récord `grados` es `ganados × 1000 + estrellas`.
- **Rocas Espaciales** (V36, `juego-local-14.html`, game-028, BG Kit): reglas puras entre los marcadores (`RE.crear`, `G.paso`, `G.dinamita()`, `RE.bot`); la nave se maneja con `G.nave.ux/uy` (palanca) y `G.nave.tira`. El campo da la vuelta: para distancias usá `RE.lejos`.
  Turnos en `ZONAS` (`q` pedido, `t` aire, `m` rocas a la vez, `j` jefe). El récord `turnos` es `cumplidos × 1000 + estrellas` y de ahí salen los vales del taller (`vales()`): no cambies esa cuenta. El Turno extra usa siempre la nave `EXTRA`.
- **Snake** (V37, `juego-local-1.html`, game-011, BG Kit): reglas puras entre los marcadores (`VB.crear`, `G.paso`, `G.girar(d)`, `VB.bot`); `d` es 0 derecha, 1 abajo, 2 izquierda, 3 arriba. Toda casilla vecina sale de `G.sigue(x, y, d)` (borde abierto y puertas). Mapas y tareas en `ZONAS`, explicados arriba del bloque.
  Al jefe se lo atrapa si `G.encierro()` da `CERCO` casillas o menos. Los ids de `COSM` sin `est` ya están comprados: no se tocan; los que tienen `est` se ganan con estrellas. El récord `monte` es `cumplidas × 1000 + estrellas`.
- **Buscaminas** (V38, `juego-local-8.html`, game-018, BG Kit): reglas puras entre los marcadores (`BM.crear`, `G.abrir/marcar/racimo/usarPincel/usarFarol(i)`, `G.guia()`, `BM.bot`). El tablero se arma en el primer toque y **solo se entrega si `resolver()` lo termina sin adivinar**:
  si cambiás trampas, mapas o `niv`, corré `estatico/buscaminas.test.js`. Mapas en `ZONAS` (letras explicadas arriba del bloque); una reliquia por excavación en `RELIQUIAS` y su dibujo en `ARTE`, en el mismo orden. El récord `expedicion` es `terminadas × 1000 + estrellas`; `facil`, `medio` y `dificil` siguen en segundos (menos es mejor).
- **Nonograma** (V39, `juego-local-27.html`, game-041, BG Kit): reglas puras entre los marcadores (`NM.crear`, `G.poner(lista, v)`, `G.trazo(a, b, pincel)`, `G.pista()`, `NM.bot`). Láminas en `ZONAS` (letras y colores explicados arriba del bloque). `armar()` las resuelve solo con lógica y, si alguna se traba,
  deja azulejos ya pegados (`T.fijas`); los murales van en 4 partes de 8×8. Si cambiás dibujos, corré `estatico/nonograma.test.js`. Lo que queda por la mitad va en `BG.save('curso')`. El récord `taller` es `terminadas × 1000 + estrellas`; `n5`, `n10` y `n15` siguen en segundos (menos es mejor).
- **Sudoku** (V40, `juego-local-35.html`, game-049, BG Kit): reglas puras entre los marcadores (`SK.crear`, `G.poner/anotar/borrar`, `G.pista()` + `G.aplicar(z)`, `SK.bot`). Páginas en `ZONAS`, trucos (`ret`, `dia`, `ven`, `par`) explicados arriba del bloque. `paso()` es la lógica: la usan el generador, la pista y el bot, así que
  una hoja solo se entrega si se puede explicar entera. Si tocás `ZONAS`, `CLASICO` o `DIA`, corré `estatico/sudoku.test.js`. La hoja del día sale de la fecha del celu (`semilla` = AAAAMMDD): **cambiar el generador cambia la hoja de ese día**. El récord `cuaderno` es `terminadas × 1000 + estrellas`, `dia` cuenta hojas del día hechas y las 4 dificultades siguen en segundos.
- **Crucigrama** (V41, `juego-local-29.html`, game-043, BG Kit): reglas puras entre los marcadores (`CR.crear`, `G.escribir/borrar/tocar/otra`, `G.revisar/letra/palabra`, `CR.bot`). Palabras en `BANCO` (`PALABRA|pista`, de 3 a 10 letras, sin tildes, con Ñ, ninguna repetida entre secciones y sin que la pista
  contenga la palabra); páginas en `ZONAS` (`s` = palabra del titular, `t` = titular con `{}`). Si tocás palabras o páginas, corré `estatico/crucigrama.test.js`. La edición del día sale de la fecha (`semilla` = AAAAMMDD): **cambiar `BANCO`, `OCULTAS` o el generador cambia la de ese día**. El récord `diario` es `terminadas × 1000 + estrellas`, `dia` cuenta ediciones hechas y `default` (Clásico) sigue en segundos.
- **Cinco Letras** (V42, `juego-local-9.html`, game-019, BG Kit): reglas puras entre los marcadores (`IM.crear`, `G.escribir/borrar/enviar/pista`, `IM.marcas`, `IM.bot`). `DIC` son las palabras que se aceptan (lista con licencia MIT: **el aviso no se borra**), `COMUNES` las que salen en el día y en Libre, y `ZONAS` los encargos (`t` = frase con `{}`,
  `h` = opciones de cada hueco, `f` = hojas, `p` = hojas para la estrella, `m` = `uno`/`cadena`/`dos`, `g` = tipos gastados). Si tocás palabras o encargos, corré `estatico/cinco-letras.test.js`. **Cambiar `COMUNES` cambia la palabra del día.** El récord `taller` es `terminados × 1000 + estrellas`; `default` es la mejor racha entre el día y Libre.
- **Trivia** (V43, `juego-local-20.html`, game-034, BG Kit): reglas puras entre los marcadores (`TV.crear({prog}|{clasico})`, `G.responder/elegir/apostar/comodin/seguir/paso`, `TV.duelo`, `TV.bot`). Preguntas en `TEMAS` (con `*` las difíciles), `VF`, `ORDEN` (ya en orden), `NUMERO`, `COLADO` (primero el que no va) y `PISTAS`; formatos explicados arriba de cada lista.
  Programas en `CICLOS`. Bandera nueva: `BANDERAS` y su dibujo en `bandera()`. Si tocás preguntas o rivales, corré `estatico/trivia.test.js`. El récord `programa` es `ganados × 1000 + estrellas`; `default` es el Clásico con el puntaje de siempre: no cambies esa cuenta.
- **Blackjack** (V44, `juego-local-30.html`, game-044, BG Kit): reglas puras entre los marcadores (`BJ.crear({nivel}|{libre,banco}|{duo})`, `G.apostar/pedir/plantarse/doblar/dividir/usar/seguir`, `G.consejo()`, `BJ.bot`). Las cartas salen de una cola: `G.paso(dt)` las va sacando y `G.correr()` las saca todas; con la cola llena no se acepta ninguna jugada.
  Puertos en `TRAMOS` (`r` regla, `x` encargo), reglas de mesa en `REGLA` y su postal en `postal()`. Si tocás números, corré `estatico/blackjack.test.js`. El récord `travesia` es `puertos × 1000 + estrellas`; `default` es lo máximo de la Mesa libre y se manda una vez al levantarse (`cobrar()`). `bank` son las fichas guardadas de antes: no renombrar. Las fichas nunca se cruzan con VicioCoins.
- **Bodeguero** (V45, `juego-local-42.html`, game-056, BG Kit): reglas puras entre los marcadores (`BO.crear({nivel}|{clasico}|{m,p})`, `G.mover(d)`, `G.deshacer()`, `G.alcance(i)`, `G.buscar()`, `BO.resolver`, `BO.bot`); `d` es 0 derecha, 1 abajo, 2 izquierda, 3 arriba. Letras de los mapas explicadas arriba del bloque.
  Turnos en `MUNDOS` (`p` = mínimo de empujes, `e` = el envío, con su dibujo en `ENVIO` en el mismo orden). Si tocás mapas, corré `estatico/bodeguero.test.js`: los resuelve todos y compara el mínimo. El récord `turnos` es `hechos × 1000 + estrellas`; `default` y el guardado `prog` son del Clásico de antes: no renombrar.
- **Salta Rana** (V46, `juego-local-43.html`, game-057, BG Kit): reglas puras entre los marcadores (`SR.crear({nivel}|{semilla}|{clasico})`, `G.saltar(d, largo)`, `G.paso(dt)`, `SR.bot.jugar(G, {pausa, falla})`); `d` es 0 adelante, 1 derecha, 2 atrás, 3 izquierda. Todo en casillas y con la posición sacada del reloj (`SR.pos(l, o, t)`), así el bot mira el futuro.
  Cruces en `ZONAS`: una letra por fila, de abajo hacia arriba (explicadas arriba del bloque), 3 farolitos y un `M` en cada uno; `s` es la semilla. Si tocás filas, velocidades o el generador, hay que **volver a elegir semillas**: `estatico/salta-rana.test.js` termina los 20 sin perder una vida. Músico nuevo: `m` en `ZONAS`, su aspecto en `ASPECTO` (mismo orden) e `instrumento()`.
  El récord `gira` es `hechos × 1000 + estrellas`; `lejos` son filas y `default` es el Clásico, con los números de siempre: no cambies `VIEJO`.
- **Ratón a la Fuga** (V47, `juego-local-25.html`, game-039, BG Kit): reglas puras entre los marcadores (`RF.crear({nivel}|{larga: semilla})`, `G.mover(d, corre)`, `G.tirar()`, `G.paso(dt)`, `RF.bot`, `RF.jugar`, `RF.clasico()`); `d` es 0 arriba, 1 derecha, 2 abajo, 3 izquierda y las casillas son `y * 11 + x`. `G.ve(g)` da lo que ve cada gato: lo usan el dibujo **y** las reglas.
  Golpes en `ZONAS` como recetas (`b` muebles, `g` gatos, `c` tablas, `a` alfombras, `m` repasadores, `x` trampas, `ev` luz o trueno; `s` semilla). Si tocás recetas, tiempos, vista o `armar()`, hay que **volver a elegir semillas** (también las de `LARGA`): `estatico/raton-fuga.test.js` las termina sin que la agarren. Queso nuevo: `q` en `ZONAS` y su dibujo en `QUE`, en el mismo orden.
  El récord `picada` es `hechos × 1000 + estrellas`; `noche` son quesos y `default` es el Clásico, con los números de siempre. El id `pacman` de `BG.init` es la llave de lo guardado: no renombrar.
- **Enjambre Estelar** (V48, `juego-local-23.html`, game-037, BG Kit): reglas puras entre los marcadores (`EN.crear({zona,n,taller}|{infinito})`, `G.meta` o `G.ux`, `G.sapo()`, `G.paso(dt)`, `EN.bot`; los modos de siempre son `EN.viejo('enjambre'|'inv')` y `EN.botViejo`). Niveles en `ZONAS` (`o` oleadas `[forma, bichos]`, `V` velocidad, `b` y `d` ritmo, `j` jefe),
  formas en `FORMAS` (cada número es un bicho de la lista). Bicho nuevo: `BICHOS`, su movimiento en `arranca()`/`paso()`, su dibujo en `ARTE` y `COL`. Jefe nuevo: `pasoJefe` y `JEFE`. Si tocás números, corré `estatico/enjambre-estelar.test.js`. El récord `huerta` es `terminados × 1000 + estrellas` y de ahí salen los vales; `default` e `inv` son los modos de siempre: no cambies sus números. El id `galaga` de `BG.init` es la llave de lo guardado, y el aviso MIT de 90s-games no se borra.
- **Space Shooter** (V49, `juego-local-4.html`, game-014, BG Kit): reglas puras entre los marcadores (`SP.crear({zona,n,juguete}|{jefes:true})`, `G.meta` `{x, y}` o `G.ux/uy`, `G.caja()`, `G.paso(dt)`, `SP.bot`; el Clásico es `SP.viejo(semilla)`, con campo de 480×720). `G.cuerda` (0 a 100) decide el disparo (`G.nivel()`, 0 a 3). Niveles en `ZONAS`: cada oleada es letra + cantidad + formación, explicadas arriba del bloque; `x` es `viento`, `remolino` u `oscuro`.
  Enemigo nuevo: `BICHOS`, `mueve()`, `ARTE` y `COL`. Jefe nuevo: `JV`, `G.partes()`, `pasoJefe()`, `JEFE` y `JEFEARTE`. Juguete para manejar: `JUGUETES` (`e` = estrellas), `dispara()` y `MIOS`. Si tocás números, corré `estatico/space-shooter.test.js`. El récord `cuarto` es `terminados × 1000 + estrellas` y de ahí salen los juguetes abiertos; `default` es el Clásico: no cambies sus números. El id `spaceshooter` es la llave de lo guardado.
- **Lluvia de Bloques** (V50, `juego-local-7.html`, game-017, BG Kit): reglas puras entre los marcadores (`MB.crear({nivel}|{modo: 'maraton'|'sprint'|'ultra'})`, `G.mover/girar(d)`, `G.soltar/guardar/soga()`, `G.suave`, `G.paso(dt)`, `MB.bot`). Fletes en `ZONAS` (campos explicados arriba del bloque); `PAR` son los muebles para la segunda estrella. Lo que pasa cada tantos muebles está en `EVS`, con su nombre en `NOM` y su efecto en `EV`.
  Mueble nuevo: `FORMA`, `MUEBLE`, `COL` y `DET` (se dibuja casilla por casilla, para que se vea bien cortado). Cliente nuevo: `c` en `ZONAS`, `GENTE`, `CLI` y `DICE`. Mueble de la casa: `COSAS`, en el orden de los fletes. Si tocás números, corré `estatico/lluvia-bloques.test.js`. El récord `mudanza` es `hechos × 1000 + estrellas`; `default` (Maratón), `sprint` (milisegundos) y `ultra` son los de siempre: no cambies sus reglas. El id `tetris` de `BG.init` es la llave de lo guardado.
- **Endless Runner** (V51, `juego-local-5.html`, game-015, BG Kit): reglas puras entre los marcadores (`ER.crear({nivel})`, `G.paso(dt, {salta, tiene, baja})`, `ER.bot`; los modos de siempre son `ER.viejo('default'|'turbo'|'sprint', semilla)` y `ER.botViejo`). El peso va de 0 a 100 y `ER.tipo(peso)` da el cuerpo (0 liviano, 1 justo, 2 pesado).
  Los caminos se arman con `TRAMOS` (filas de arriba para abajo, la última es el suelo; letras explicadas arriba del bloque) y cada página de `ZONAS` dice cuáles usa (`t`), cuál muestra primero (`u`), su encargo (`e`), las harinas si es persecución (`j`) y la semilla (`s`). Si tocás tramos, saltos o pesos, hay que **volver a elegir semillas**: `estatico/endless-runner.test.js` termina las 20 con sus tres estrellas.
  Página nueva: su cuadrito en `VIN`, en el mismo orden. El récord `historia` es `terminadas × 1000 + estrellas`; `default`, `turbo` y `sprint` son los de siempre: no cambies `MODOS` ni `ESTADOS`. El id `endlessrunner` es la llave de lo guardado.
- **¡Adrián Come!** (V52, `juego-local-10.html`, game-020, BG Kit): reglas puras entre los marcadores (`AD.crear({nivel, semilla})`, `G.paso(dt, {ux | meta, come})`, `AD.bot`; los modos de siempre son `AD.viejo('default'|'tiempo'|'picante', semilla)` y `AD.botViejo`, con su campo de 520×720). Platos en `PLATOS` (capas de abajo para arriba) y alto de cada ingrediente en `ING`, con su dibujo en `IG`.
  Noches en `ZONAS` (campos explicados arriba del bloque; `r` = torneo contra un rival de `RIV`). Plato nuevo: `PLATOS`, `ING`, `IG` y `PLATON` (qué plato suma cada noche a la carta). Lo que cae sale al azar, así que la dificultad se mide con varias semillas: si tocás números, corré `estatico/adrian-come.test.js`. El récord `noches` es `terminadas × 1000 + estrellas`; `default`, `tiempo` y `picante` son los de siempre: no cambies `MODOS`. El id `adrian` es la llave de lo guardado.
- **Cuatro en Línea** (V53, `cuatro-en-linea.html`, game-060, SDK): reglas puras entre los marcadores (`C4.crear`, `C4.mover(e, m)`, `C4.jugadas`, `C4.bot(e, v, azar)`, `C4.mate/sirve/defensa`, `C4.clave`); `m` es 0 a 6 para soltar y 7 a 13 para sacar la de abajo. **Online se juega siempre sin regla**: `caballo`, `tombola` y `sacar` son solo para la Kermés y el mismo celu.
  Puestos en `LUGARES` (`v` = cómo juega el vecino, `f` = fichas para la tercera estrella; `a` = acertijos `[jugadas, en cuántas se gana]`, con una sola primera jugada buena). Vecino nuevo: `GENTE` y `cara()`. Lo que se ve va por su lado en `Feria` (`Feria.jugada(q)` lo pone en cola, `Feria.poner(E)` lo pone de golpe). Si tocás reglas o puestos, corré `estatico/cuatro-en-linea.test.js`.
  El récord `kermes` es `puestos × 1000 + estrellas` (`bg-score`, sin premio) y las estrellas van en `localStorage.av_c4_kermes`; el premio sale de `AV_MATCH_END` como `solo`, y un acertijo resuelto no vuelve a pagar. `getBotMove` (bot fácil, difícil y del Ranked) conserva sus números. Fue el primer juego del SDK con `musica.js`: se conecta con `Musica.conectar` y suena por `AVAudio.master`.
- **Ludo** (V54, `ludo.html`, game-061, SDK): reglas puras entre los marcadores (`LU.crear({js, m, r, visita, ter, afuera})`, `LU.jugadas(e, v)`, `LU.mover(e, k, v)`, `LU.sigue(e, otra, seco)`, `LU.peligro`, `LU.bot`). **Online se juega siempre con 2 fichas y sin regla**: `tunel`, `dulce`, `dados`, la visita y los terrones son solo del Picnic y del mismo celu.
  `LU.clasico` es el bot de siempre (bots libres, bot del Ranked y jugada automática de `AVReloj`): todos los celulares tienen que elegir igual, no cambies sus números. Picnics en `LUGARES` (`q` rivales, `err` cuánto se distraen, `v` visita, `e` encargos de `ENCARGO`). Si tocás algo, corré `estatico/ludo.test.js`.
  `LU.mover` aplica todo de una y `Mantel.jugada(q, E)` devuelve cuánto dura el viaje: el juego espera con `setTimeout`, nunca con los cuadros, para que una pantalla dormida no trabe el online. Dibujos en `bicho()`, `laVisita()` y `comida()` (una por picnic, en el mismo orden). El récord `picnic` es `ganados × 1000 + estrellas` y las estrellas van en `localStorage.av_ludo_picnic` (1 ganar, 2 y 4 los encargos, se suman entre partidas).
- **Generala** (V55, `generala.html`, game-062, SDK): reglas puras entre los marcadores (`GE.crear({n, r, cats, caf, med})`, `GE.vale(e, i, casilla, dados, tiro)`, `GE.anotar`, `GE.pasar`, `GE.plan`, `GE.bot`). **Online se juega siempre clásica y con la planilla entera**: `ases`, `pedido`, `seis`, el cortado y la medialuna son solo de la ronda y del mismo celu.
  `GE.viejoGuarda` y `GE.viejoElige` son el bot de siempre (bot libre, bot del Ranked y jugada automática de `AVReloj`): todos los celulares tienen que elegir igual, no cambies sus números. `GE.plan` cuenta todas las combinaciones: lo usan los parroquianos y las pruebas.
  Mesas en `BARES` (`q` rivales, `c` planilla de `CORTA`, `err` cuánto se distraen, `e` encargos de `ENCARGO`). Si tocás algo, corré `estatico/generala.test.js`. Parroquiano nuevo: `GENTE`, `busto()` y `GUSTO`; posavasos en `MOTIVO`, en el orden de las mesas.
  `Mesa.tirar(valores, apartados)` devuelve cuánto tarda y el juego espera con `setTimeout`, nunca con los cuadros. `Cubo.dibujar` es el dado en 3D. El récord `ronda` es `ganadas × 1000 + estrellas` y las estrellas van en `localStorage.av_generala_ronda` (1 ganar, 2 y 4 los encargos, se suman entre partidas).
- **Ocho Loco** (V56, `ocho-loco.html`, game-063, SDK): reglas puras entre los marcadores (`OL.crear({n, semilla|rnd, r, tin, m})`, `OL.aplicar(e, a)`, `OL.jugar(e, L, color)`, `OL.tanda(e, i, k)`, `OL.pide`, `OL.pasar`, `OL.entintar`, `OL.bot`). **Online se juega siempre clásico**: `ochos`, `pila`, `serie` y la tinta son solo del Taller y del mismo celu.
  `OL.aplicar`, `OL.ACCION` y el reparto con semilla son el protocolo: celulares con versiones distintas tienen que entenderse, no los cambies. `OL.viejo` es el bot de siempre (bots libres y Ranked). `deck`, `discard`, `currentIdx`, `log`… son lecturas de `E`, no se escriben.
  Tiradas en `TALLERES` (`q` rivales, `m` cartas de cada uno, `err` cuánto se distraen, `e` encargos de `ENCARGO`). Si tocás algo, corré `estatico/ocho-loco.test.js`. Animal: `bicho()`, `OJO` y `GENTE`; carta: `naipe()` (se imprime una vez en `Imprenta`); afiche: `AFICHES`, en el orden de las tiradas.
  El récord `taller` es `hechas × 1000 + estrellas` y las estrellas van en `localStorage.av_ocho_taller` (1 ganar, 2 y 4 los encargos, se suman entre partidas).
- **Botón ☰** (V45): un juego del BG Kit con `pausable: false` tiene que llevar `menu: true` en `BG.init` (`'simple'` = sin Reiniciar); si no, en el celu no hay cómo volver al menú. Avisa con los eventos `menu` y `menu-fin`.
- **Visor en el celular** (V47.1): `body.jp-lleno` (todos los juegos) deja el marco entero en pantalla; `body.jp-pantalla` es la pantalla completa hecha con CSS cuando el navegador no la tiene. Nunca abras el juego en otra pestaña.
- **Perder un nivel** (V47.1): en los modos `formato: "obras"` no se manda `bg-score` hasta tener un nivel completado (nada de `Math.max(1, …)`). El visor además ignora los puntajes de menos de 1000 en esos modos.
- **Plan de identidad** (V32): `PLAN-IDENTIDAD.md` dice qué se le hace a cada juego, en qué orden y cuáles están terminados. **Leelo antes de retocar un juego.**
- **Música** (V32): `kit/musica.js`, documentado en su encabezado. El juego lo carga con `<script src="kit/musica.js?v=N">` (el mismo `?v` que `sw.js`), declara `const CANCIONES = [ … ];` y llama `Musica.tocar(CANCIONES[i])`,
  `Musica.nivel(n)` y `Musica.parar()`. Con BG Kit se conecta solo (`music: true` en `BG.init`); en los demás, `Musica.conectar({ctx, bus, callar})`. `musica.test.js` revisa acordes, notas y duraciones.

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
  copiado en cada juego para que siga siendo un solo archivo. Desde V19 los 5 juegos nuevos traen el bloque **AVKit**
  (va después del objeto `AltoVicioSDK`), que suma a lo de abajo:
  - sonidos `card`, `deal`, `shot`, `splash`, `explosion`, `merge`, `slide`, `tick`, `spin`, `basta`, `error`;
  - `avBurst(elemento | {x, y}, colores, n)` (chispas), `avCartel(texto, color)` (cartel grande) y `avToast(texto)`;
  - `esc()`, `IS_PREVIEW`, `EN_PORTAL`, `ES_DESAFIO` y `avRandom(seed)` (generador con semilla);
  - `AVRoom`: `buscar(n, alListo)` pide la sala y muestra la espera, `send('AV_SEND_…', datos)`, `on('AV_REMOTE_…', fn)`,
    `onPeer(seat, online, left)`, `seat`, `n`, `seed`, `nombre(seat)` y `salir()`.
  Uso de lo común:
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
- Tercer tipo de cosmético (V19): `card_back` (dorsos de cartas), con la misma forma que `skin` y `dice`. Se compra como
  `card_back_<id>` y se equipa con `Storage.equiparItemJuego(juegoId, "card_back", id)`.
- `cosmeticosNombres: { skin: "Escenario" }` cambia el título de la sección en el panel (por defecto "Tablero" y "Dados").
- Miniatura en `assets/thumbs/hd-game-0NN.svg` (400×225) o `cap-game-0NN.webp` (640×360).
- `apaisado: true` (V26): el visor también ocupa toda la pantalla con el celular acostado (`body.av-apaisado` en `css/styles.css`).

## 3. Protocolo `postMessage` (juego ↔ portal)
Todos los mensajes son objetos `{ type, … }`. El juego solo le habla a `window.parent`.

| Mensaje | Sentido | Datos | Qué hace |
|---|---|---|---|
| `AV_MATCH_END` | juego → portal | `payload: { gameId, mode, playersCount, result }` | Fin de partida. `mode`: `'ranked' \| 'local' \| 'solo' \| 'solo_hard' \| 'solo_easy'`; `result`: `'win' \| 'loss' \| 'draw'` (desde el punto de vista del jugador de ese celular; en Local, `win` si alguien ganó). El portal premia según `ECONOMY_MODE`. **El juego nunca suma monedas ni XP.** |
| `AV_EXIT_GAME` | juego → portal | — | El jugador tocó "Salir": el portal cierra la sala y vuelve al lobby. |
| `AV_EQUIP_SKIN` | portal → juego | `skinId` | Cambia el tablero en vivo (vista previa de la tienda). |
| `AV_EQUIP_DICE` | portal → juego | `diceId` | Cambia los dados en vivo. |
| `AV_EQUIP_CARD_BACK` | portal → juego | `cardBackId` | Cambia el dorso de las cartas en vivo (Ocho Loco). |
| `AV_EQUIP_ITEM` | juego → portal | `tipo` (`skin`), `id` | El jugador equipó una skin desde la tienda del juego (V20). El portal la guarda solo si la tiene. |
| `AV_FIND_MATCH` | juego → portal | `gameId, playersCount, casual?` | Pide partida online. `casual: true` = Online Casual (otra cola, no cambia el Elo); sin eso, Ranked (V23). |
| `AV_GET_RANKED` → `AV_RANKED_INFO` | juego ↔ portal | `elo, delta, liga, icono, partidas` | V23: Elo Ranked y liga del juego. Llega también al terminar un Ranked con el cambio (`delta`). |
| `AV_CANCEL_MATCH` | juego → portal | — | Cancela la búsqueda. |
| `AV_MATCH_STATUS` | portal → juego | `text` | "Buscando rivales… 1/4". |
| `AV_ROOM_READY` | portal → juego | `seat, playersCount, names[], seed, privada, casual, ranked` | Sala completa. `seat` es el asiento absoluto (0 empieza); `names[seat]` es `"Vos"`. `seed` es un entero igual para todos (Ahorcado sortea con él las mismas palabras); `privada` es `true` en un desafío. |
| `AV_MATCH_ERROR` | portal → juego | `message` | Sin conexión, sin Firebase, etc. |
| `AV_PEER_STATUS` | portal → juego | `seat, online, left` | Un rival se desconectó, volvió o abandonó. |
| `AV_SEND_MOVE` → `AV_REMOTE_MOVE` | juego → portal → rivales | `col` (0-6), `tokenIdx` (0-3) o `move: {fr, fc, tr, tc, promo?}` (0-7, `promo` `q\|r\|b\|n`) | Jugada (Cuatro en Línea, Ludo, Ajedrez). Chip-Tune Battle: `{accion: 0-2, ronda: 1-500}`. El ajedrez la vuelve a validar contra las jugadas legales. |
| `AV_SEND_ROLL` → `AV_REMOTE_ROLL` | ídem | `value` (1-6) | Tirada de dado (la tira quien tiene el turno y la manda). |
| `AV_SEND_STATE` → `AV_REMOTE_STATE` | ídem | `state` (objeto JSON, < 20 KB) | Estado completo (Generala), registro de acciones (Ocho Loco) o progreso (duelo de Ahorcado: `{score, res, idx, done}`). |
| `AV_SEND_FLEET` → `AV_REMOTE_FLEET` | ídem | `{hash}` (64 hex) o `{board, salt}` (64 dígitos 0-5, sal 8-32 `[0-9a-z]`) | Flota comprometida y revelada (Batalla Naval). |
| `AV_SEND_SHOT` → `AV_REMOTE_SHOT` | ídem | `r, c` (0-7), `res?` (0-2), `sunk?` (1-5) | Disparo y su respuesta (Batalla Naval). |
| `AV_SEND_ANSWERS` → `AV_REMOTE_ANSWERS` | ídem | `round` (1-10), `answers` (5 categorías, ≤ 40 letras) | Planilla de una ronda (Tutti Frutti). |
| `AV_SEND_SCORE` → `AV_REMOTE_SCORE` | ídem | `score` (0-10.000.000), `done` | Puntaje en vivo (2048 Duelo). |
| `AV_SEND_CHAPAS` → `AV_REMOTE_CHAPAS` | ídem | `ronda` (1-99) con `{hash, huella}` o `{plan, sal, falta?}` | Sello y jugada de una ronda (Fútbol de Chapas). `plan`: `F0`-`F3` o hasta 3 tiros `ficha,x,y` separados por `;`. |
| `AV_MATCH_BOT` | portal → juego | `playersCount, bot: {name}, names[]` | V21: nadie entró al Ranked en 6 s. El juego cierra la espera y llama `avContraBot(d)`. Lo que reporte va como `solo`. |
| `AV_GAME_EVENT` | juego → portal | `kind: 'start' \| 'banner' \| 'cartel'`, `mode` o `text` | V21: `avEvento()`. `start` arma la barra de jugadores (Solo = vos + bot, Local = nada); los carteles hacen reaccionar al bot. |
| `AV_SEND_EMOTE` | juego → portal | `e` (0-5) | V21: `avEmote(i)`, igual que tocar 💬 en el visor. |
| `AV_EMOTE` | portal → juego | `seat, e, text` | V21: llegó el emote de un rival (el juego puede ignorarlo; el visor ya lo muestra). |

- Cosméticos equipados también por URL: el visor abre el juego con `?skin=…&dice=…&card_back=…`.
- `AV_MATCH_END` puede traer `score` (2048): si el juego tiene `rankingSemanal: true`, el portal guarda el mejor puntaje de la semana (§6.2).
- El portal valida cada `AV_SEND_*` (enteros en rango, tamaño del estado) antes de guardarlo y otra vez al recibirlo.
- **Asientos absolutos:** todos ven el mismo tablero. El jugador del asiento N usa el color / la columna N;
  los demás son `isRemote`. Así las jugadas se aplican igual en todos los celulares.
- Las jugadas que llegan mientras el juego está animando se encolan (ver `drainRemote()` en Ludo).
- `AV_PEER_STATUS` con `left: true` después de empezar: el que queda gana **siempre**, aunque el rival ya hubiera terminado su duelo; de a 3 o 4 se
  saltea su turno (`out`). El visor lo manda al salir y también tras 45 s sin conexión (`Rooms.AUSENCIA_MS`, medido con `players/{uid}/offAt`).
- V26.2: todos los `AV_REMOTE_*` traen `hace` (ms desde que se jugó, hora del servidor) y el visor manda `AV_NET_STATUS {online}` cuando se corta la conexión propia.
- **Reloj de turno (`AVReloj`, V26.2)**: el mismo bloque `/*AVRELOJ*/ … /*AVRELOJ:FIN*/` en Cuatro en Línea, Ludo, Generala, Ocho Loco, Damas y Batalla Naval (una prueba revisa que sean
  iguales). El juego llama `armar(seat, esMio)` al empezar un turno, `jugo(seat, hace)` con cada jugada, `parar()` al terminar, y define `vencer(enviar)`
  y `abandono(seat)`. `vencer` tiene que ser **determinista** (sin `Math.random`; usar `AVReloj.azar(k)`): si el celular de quien juega está congelado, los demás hacen esa misma jugada a los 8 s.
- V26.4: Batalla Naval suma `relojFlota` (60 s para ubicar; 90 s sin la flota rival = se fue). Con el celular congelado se pierde el turno, porque el resultado del disparo lo sabe el otro.
  Ajedrez no usa `AVReloj`: `Crono` descuenta 10 min por jugador con la hora del servidor (`hace` o `ts`) y al rival se le reclama el tiempo 8 s después.
- Al rendirse o abandonar: primero `reportMatchEnd` y después `AVRoom.salir()`. Sin sala en juego, el visor ignora un resultado `ranked` (V26.4).
- `payload.gameId` tiene que ser el id del catálogo, el nombre del archivo o el campo `sdk` del catálogo: si no, `finDePartida()` lo ignora.
- Tutti Frutti impugna con `AV_SEND_MOVE {move:{fr: asiento, fc: categoría, tr: ronda, tc: 0}}`; `tc: 1` = "listo" en la última ronda.

## 3.1 Online Casual y Ranked (V23)
- Cada juego tiene dos botones online: **🏆 Ranked** y **🌐 Online Casual**. Los dos usan el mismo flujo; el Casual manda `casual: true`
  en `AV_FIND_MATCH` (en los de mesa, `AV_CASUAL = true`; en AVKit, el modo `casual`). El juego reporta `mode: 'ranked'` en los dos.
- El visor (`Rooms.tipoPartida`) decide: sala pública sin `casual` = Ranked → `Storage.actualizarElo(juegoId, {rivalElo, result})`;
  Casual, desafío o sala con código → se paga como `casual` y el Elo no cambia. La IA y el mismo celu nunca lo tocan.
- Elo: `usuario.ranked[juegoId]`, arranca en `ELO_INICIAL` (1000). Ligas en `LIGAS` (`ligaDeElo`). `copas` = suma de la mejor liga de cada juego.
- `archivado: "<id>"` en el catálogo: la versión vieja no sale en listados, pero se sigue abriendo por link y avisa cuál es la nueva.
- `retirado: true` (V26): fuera de listados, buscador e invitaciones, sin versión que lo reemplace. Para listar juegos usá siempre
  `juegos.filter(enCatalogo)` (`js/games-data.js`), que saca archivados y retirados.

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
- **V28, compartidos**: `COMPARTIDOS` (`js/games-data.js`) dice qué dados (`DADOS`) y mazos (`MAZOS`) valen en qué juegos. La compra queda en `items_juegos` del juego
  donde se hizo; para saber qué tiene alguien usá siempre `Storage.itemsDeJuego(u, juegoId)`, nunca `items_juegos[id]` directo. Dado o mazo nuevo: sumalo a la lista y a los temas
  de **todos** los juegos del grupo (lo revisa `catalogo.test.js`). `Storage.devolverRepetidos()` devuelve lo pagado dos veces. Blackjack (sin SDK) lee `?card_back=`.
- **V28, ofertas**: `Storage.ofertas()` sale de la fecha del lunes (`semanaTienda()`), sin guardar nada. Todo precio de accesorio, dado o mazo se muestra con `Storage.precioTienda(clave, base)`;
  lo que se cobra lo decide `storage.js`. Los tableros no entran en oferta, porque varios juegos los venden adentro con el precio de lista.
- **V28, tienda del inicio**: `js/tienda.js` + `css/tienda.css`. Colecciones en `COLECCIONES` (ids de accesorios, `dice_<id>` o `card_back_<id>`).
- Compra: `Storage.comprarItemJuego(juegoId, "skin_<id>" | "dice_<id>", precio)` → `usuario.items_juegos[juegoId]`
  (lo mismo que `bg-buy`). Equipar: `Storage.equiparItemJuego(juegoId, "skin" | "dice", id)` → `usuario.equipo_juegos[juegoId]`.
- **Juegos con tienda propia** (Ajedrez, Ahorcado): los `id` de `cosmeticos.skin` son los mismos que vende el juego con
  `bg-buy`. Lo comprado en un lado vale en el otro: el portal acepta `skin_<id>` o `<id>` en `items_juegos`, y el juego
  también (`loTengo()`). Lo que no está en el panel del portal (piezas y fondos del ajedrez, personajes del ahorcado)
  se compra solo adentro del juego.

## 6. Salas online (`/rooms/{roomId}` en Realtime Database)
- Emparejamiento: transacción en `/avMatch/{juegoId}_{jugadores}` (`{room, by, t, libres}`). El primero crea la sala
  y espera; los siguientes toman un asiento cada uno.
- `/rooms/{roomId}`: `{ gameId, n, host, status: waiting|playing|done, seats/{0..n-1}: uid, players/{uid}: {seat, name, online, left}, ev/{push}: {by, seat, t, d, at} }`.
- **Asientos (V22):** quien crea la sala la arma con `seats: {0: suUid}` (Ranked, desafío de `Social.desafiar` y sala con código).
  Para entrar, cada uno reserva `seats/{n}` con su `uid` **antes** de escribir `players/{uid}`: las reglas no dejan pisar un asiento
  tomado, ni tomar uno si la sala no está `waiting`, si es de otro desafío o si `n` es menor. `players/{uid}/seat` tiene que ser
  su asiento y no cambia nunca; cada `ev` y cada emote tienen que llevar ese mismo `seat` (las reglas y `aplicarEv()` en el visor).
  El anfitrión solo crea la sala: no puede reescribir jugadores ni jugadas. V30.1: la borra solo en `waiting` y con algún asiento libre; `status` solo avanza
  (`waiting` → `playing` → `done`) y `playing` lo marcan todos. Si la sala desaparece entera en plena partida (`salaBorrada()`), se cierra sin ganador ni Elo;
  si falta solo el jugador del rival, es abandono.
- Reglas (V19, V22): la sala la leen solo sus jugadores, el anfitrión y el invitado de un desafío (y cualquiera mientras no existe,
  para poder crearla); `status` lo lee cualquiera con sesión. Los eventos `ev` solo los escribe un jugador de la sala, una vez,
  con `by` igual a su `uid`. **Hay que publicar `firebase/database.rules.json` a mano** (consola o `npx firebase-tools deploy --only database`).
- Identidad: Google o anónima (`signInAnonymously`), igual que Impostor (AGENTS.md §7). Reglas en
  `firebase/database.rules.json` (`avMatch`, `rooms`): cada uno escribe solo su jugador y sus eventos.
- `onDisconnect()` marca `online:false`; al reconectar (`.info/connected`, o al volver a abrir la app) vuelve a `true`
  y los eventos pendientes llegan solos.
- `players/{uid}/fin` (`win|loss|draw`, no se cambia) = lo que reportó cada uno. V26.4: una victoria o empate va a `localStorage.altovicio_victorias_pendientes` y `AV.victorias` la paga
  cuando **todos** los rivales tienen `fin`, `left` o pasaron `AUSENCIA_MS` sin conexión; nunca por plazo. Si un rival también dice `win`, no se paga, salvo que su aviso sea falso a la vista
  (`Rooms.finesFalsos`: después de avisar siguió la partida). Se revisan al abrir cualquier juego.
- V28: al salir de una partida, primero se escribe `left` y recién después se anula el `onDisconnect` (al revés, cerrar la app podía dejar al jugador "conectado" para siempre).
  Si quien salió ya tenía `fin` `win` o `draw`, el rival espera `AUSENCIA_MS` antes de darlo por abandono: puede faltarle procesar la última jugada.
- V26.2: Ranked en curso → `localStorage.altovicio_ranked_pendiente`. Al salir o al volver después de cerrar la app se aplica la derrota una sola vez (`actualizarElo` con `clave` = sala).
- V26.2: `/avMatch` solo acepta crear la entrada propia (con sala propia en espera), tomar un lugar, devolver el propio, o borrar la propia, una vencida (90 s) o,
  con `libres == 1`, la de una sala donde ya tenés asiento (V26.4: primero `sentarse`, después la cola).
  Al cancelar, primero se devuelve la cola y después el asiento (las reglas lo piden en ese orden).
- Revancha: después de `AV_MATCH_END` la sala queda `done`; el próximo `AV_FIND_MATCH` la suelta y busca otra.

### 6.1 Desafíos desde Social (estilo Plato)
- Botón **"Desafiar"** en la lista de amigos y en la cabecera del chat (`pages/social.html`). Se elige uno de los
  10 juegos de `Social.JUEGOS_DESAFIO` (los del catálogo de §0).
- `Social.desafiar(amigoUid, juegoId, nombre)` (`js/social.js`):
  1. crea `/rooms/{push}` = `{ gameId, n: 2, host, status: "waiting", privada: true, invitado, created }`;
  2. manda al chat un mensaje `{ tipo: "desafio", juegoId, roomId, texto }`, que se dibuja como tarjeta con "Unirse";
  3. quien desafía entra directo a `pages/juego.html?id={juegoId}&avroom={roomId}`.
- `js/av-portal.js` ve `?avroom=`: le agrega `?desafio=1` al juego y, cuando el juego pide `AV_FIND_MATCH`, entra a esa
  sala en vez de emparejar (`Rooms.unirsePrivada`). El anfitrión es el asiento 0. Si sale antes de que llegue el amigo,
  solo se borra su lugar y la sala sigue esperando. Sala borrada o ya jugada → `AV_MATCH_ERROR` con un aviso claro.
- La tarjeta solo usa datos validados: el juego sale del catálogo y el `roomId` tiene que tener formato de Firebase.
  El nombre del amigo va con `escHtml()`. No hacen falta reglas nuevas: `rooms` ya deja crear la sala al anfitrión.

### 6.2 Ranking semanal de amigos (2048 Duelo)
- `/semanal/{juegoId}/{semana ISO "YYYY-Www"}/{uid}` = `{score, name, t}`. Lo escribe `guardarSemanal()` en `js/av-portal.js`
  con una transacción, solo para cuentas de Google y solo si el puntaje nuevo es mayor (las reglas tampoco dejan bajarlo).
- `pages/juego.html` (`cargarPodioSemanal()`) lee el de cada amigo y el propio y arma el podio de 3 arriba de la pestaña Ranking.
  Se reinicia solo cada lunes (cambia la clave de la semana). `AVPortal.semana()` da la clave actual.

## 7. App (Play Store)
- `manifest.webmanifest` (standalone, íconos 192/512 y maskable) y `sw.js` (shell y `pages/games/` con
  "primero la caché" y actualización en segundo plano). Para TWA / Capacitor ver `TAREAS.md` (A11).
- V26.4: `js/pwa.js` manda `"portadas"` al service worker y ahí se guardan de a una las portadas que no están en `PRECARGA`. Una página sin guardar (Social, Impostor…) muestra "Sin conexión"; `index.html` solo reemplaza al lobby.
- `js/pwa.js` (V22.1) registra el service worker en index, visor y Social, y muestra el cartel "Hay una versión nueva" con Actualizar.
- `sw.js` (V17):
  - `CACHE = 'altovicio-vN'`; al activarse borra todas las `altovicio-*` viejas.
  - Solo toca pedidos GET del propio sitio. Firebase (Realtime Database, Auth, Firestore), las APIs de Google y las
    rutas `/__/` de Firebase Hosting no se interceptan ni se guardan nunca (`NUNCA`).
  - Los `.html` se guardan una sola vez, sin query (`?id=`, `?avroom=`, `?skin=`).

## 8. Cómo probar en local
```bash
python3 -m http.server 8765
```
- Abrí `http://localhost:8765/pages/juego.html?id=game-060` (o de 061 a 082). Solo y Mismo Celular andan sin Firebase.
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

## 10. Juegos arcade con AVKit V20 (`pages/games/kit/avkit.js` + `avkit.css`)
Los 8 juegos de V20 (game-068 a 075, adaptados de 90s-games, licencia MIT: cada archivo conserva el aviso
"Copyright (c) 2026 Prateek") comparten un kit más completo que el de V19. Sigue siendo **un solo archivo por juego**:
- La fuente del kit está en `pages/games/kit/avkit.js` y `avkit.css`. Cada juego tiene los marcadores
  `/*AVKIT:CSS*/ … /*AVKIT:CSS:FIN*/` y `/*AVKIT:JS*/ … /*AVKIT:JS:FIN*/`, que llena
  `python3 pages/games/kit/inyectar-avkit.py`. **Si cambiás el kit, corré el script** (copia el kit en todos los juegos que tengan los marcadores).
- Antes del bloque JS el juego declara `const AV_CONFIG = { gameId, temas: { id: { '--var': color } }, skins: [{ id, nombre, precio, colores }] }`.
  Los `id` y `precio` de `skins` tienen que ser los mismos que `cosmeticos.skin` en `js/games-data.js`.
- `AVJuego.iniciar({ titulo, icono, subtitulo, metaTexto, ayuda, duelo: { segundos }, modos?, empezar(modo, rnd), detener(), empezarRanked? })`
  arma la barra de arriba, el menú (`1P Clásico` y `Duelo Ranked`), la pantalla final y la tienda de skins.
  - `empezar(modo, rnd)`: `rnd` es `avRandom(seed de la sala)` en el Ranked (el mismo mundo para los dos) y al azar en Solo.
  - `AVJuego.bucle(actualizar, dibujar)`: 60 pasos por segundo fijos (igual en pantallas de 60 y 120 Hz).
  - `AVJuego.puntos(n)` durante la partida (manda `AV_SEND_SCORE` cada 1,5 s en el Ranked) y `AVJuego.termino({ score, gano, detalle })` al final.
    En Solo, `gano` = llegó a la meta (`metaTexto`) → `result: 'win'`; si no, `'loss'`. Siempre manda `score` para el ranking semanal.
  - Duelo por puntaje: mismo tiempo para los dos; se decide cuando los dos terminan, si el rival abandona (gana el que queda)
    o 20 s después del reloj con el último puntaje del rival.
  - Un juego con Ranked propio (Chip-Tune Battle) pasa `empezarRanked` y `modos`, y cierra con `AVJuego._mostrarFin` + `reportMatchEnd`.
- `avLienzo(canvas, W, H)`: canvas de tamaño lógico fijo, escalado a la pantalla y nítido en retina; `L.punto(clientX, clientY)` da coordenadas del juego.
- `AltoVicioGamepad` (controles táctiles, multitouch, `touch-action: none`, abajo del juego sin taparlo):
  - `botonera(el, [{ lado: 'izq'|'der'|'centro', botones: [{ id, txt, sub, clase: 'grande'|'ancho'|'chico'|'a'|'b'|'c' }] }])`; se puede deslizar el dedo entre botones.
    Se lee con `presionado(id)` y `pulso(id)` (una vez por toque). `teclado({ tecla: id })` para la compu.
  - `arrastre(el, L, { pos, mover, sens, alTocar, soltar })`: movimiento relativo al dedo (Bullet Hell, Apex Predator); un toque corto llama `alTocar`.
  - `toques(el, L, { abajo, mover, arriba })`: toques directos sobre el lienzo (Titan Clash, Cyber Breach, carriles de Rhythm Master).
- Skins dentro del juego (botón 🎨): primer toque prueba, segundo compra con `bg-buy {item: 'skin_<id>', price}`.
  `pages/juego.html` cobra siempre el precio del catálogo (nunca menos que ese). Al equipar, el juego manda
  `AV_EQUIP_ITEM {tipo: 'skin', id}` y `js/av-portal.js` lo guarda con `Storage.equiparItemJuego` (solo si ya la tiene).
- Sonidos extra (`AltoVicioSDK.sfx`): `jump`, `laser`, `hit`, `hurt`, `coin`, `power`, `dash`, `hack`, `alarm`, `shield`, `special`,
  `nitro`, `brake`, `count`, `go`, `miss`, `kick`, `hat`, `bass` (frecuencia), `note` (frecuencia). `avVibrar(patrón)` respeta el botón de sonido.
- Chip-Tune Battle online: elecciones simultáneas ocultas, `AV_SEND_MOVE {accion: 0 atacar | 1 defender | 2 especial, ronda}`.
  Las dos partes resuelven la ronda con el mismo `avRandom(seed)` (4 números por ronda). 20 s por ronda (si no elegís, defiende solo).
- Auditoría táctil (V21): ningún `.avgp-btn` baja de 48 px (`min-width/min-height`, y `.chico` con `max(48px, …)`).
  Medido con Playwright en 360, 390, 412 y 430 px de ancho y en pantallas de 640 px de alto.
- Probar los controles táctiles en un celu: ver §8 (mismo Wi-Fi: `python3 -m http.server 8765 --bind 0.0.0.0` y abrir
  `http://IP-de-la-compu:8765/pages/games/retro-racer.html`; sin el portal no hay Ranked ni compras, pero sí 1P y las skins de prueba).

## 11. Capa social y competitiva (V21, `js/av-portal.js`)
Todo vive en el visor, así funciona igual en los 25 juegos sin tocar sus reglas.
- **Barra de jugadores** (`#av-hud` dentro de `.jp-top`): avatar con `renderAvatar` (incluye el **marco**), nombre (con `textContent`) y 🤖 para el bot.
  En el celu reemplaza al título mientras dura la partida. Cada jugador escribe `players/{uid}/look = {e, m, t, s, l}` (avatar, marco,
  título, sombrero, lentes); al leerlo se validan los ids (`ID_OK`) y el catálogo ignora los que no existen.
- **Emotes**: `AV.EMOTES = ["¡Buena jugada!", "GG", "😱", "🔥", "😂", "⚡"]`. Botón 💬 → menú de 6 (botones de 48 px), 1 cada 2 s.
  En sala: `/rooms/{roomId}/emotes/{push} = {by, seat, e, at}` (reglas: solo jugadores, `by` = su uid, `e` 0-5). Burbuja de 2,5 s.
  En Solo: `Bot.responder(i)` contesta (75%), `Bot.reaccionar(texto)` con los `AV_GAME_EVENT` (como mucho cada 7 s) y `Bot.alTerminar`.
- **Bot a los 6 s** (`Rooms.probarBot`, `BOT_ESPERA = 6000`): solo para el anfitrión que sigue solo en una sala pública.
  Saca su lugar de `/avMatch` con una transacción **solo si nadie lo tomó** (`room` igual y `libres === n-1`); si alguien entró, sigue la sala real.
  Si no, borra la sala y manda `AV_MATCH_BOT`. Cada juego define `avContraBot(d)`:
  - mesa / cartas / palabras: `startGame('solo' | 'solo_hard')` (Batalla Naval `initMatch('solo')`, Ajedrez IA Club, Ahorcado `Duelo.contraBot`);
  - AVKit V20: duelo con `AVRoom.bot = true` y `_botDuelo()` (rival simulado con tu ritmo ±18%); Chip-Tune usa `modoBot: 'ia'`.
  - Todo lo que reportan va como `solo` (el kit y Ahorcado cambian `ranked` por `solo` si `bot`). Desafíos y salas con código nunca caen en un bot.
  - El rival usa el nombre del bot (`d.bot.name`): los juegos de mesa lo guardan en `avBotNombre` (V22.1) y su modo Solo lo usa
    en vez de "Bot" / "IA"; un Solo común (`startGame` sin pasar por `avContraBot`) lo vuelve a `null`.
- **Salas con código** (botón 🔑): `AV.crearSalaCodigo()` reserva `/avCodigos/{COD}` (4 caracteres de `ABCDEFGHJKMNPQRSTUVWXYZ23456789`,
  transacción, vence a las 3 h) y crea `/rooms/{id}` con `privada: true, codigo`. `AV.unirseConCodigo(cod)` lee el código y abre
  `pages/juego.html?id={juego de la sala}&avroom={id}`: desde ahí es el camino de los desafíos (§6.1). Al terminar, el anfitrión borra el código.
  Reglas: `avCodigos` lo escribe quien lo crea (o cualquiera si venció) y las salas con `codigo` las puede leer cualquiera con sesión.
- **Perfil & Social**: ítems con `social: true` en `js/avatar.js` (marcos `neon_ring`, `gold_crown`, `fire_aura`, `pixel_frame` en
  `assets/tienda/marcos/*.svg`; banners `bn_*` en `assets/tienda/fondos/`; títulos `t_estratega`, `t_rey_ludo`, `t_leyenda_retro`).
  Se venden en la pestaña "✨ Perfil & Social" del lobby, en "Personalizar" del visor (primer toque prueba en la barra, segundo compra)
  y con `bg-buy {item: "perfil_<id>"}` desde un juego. Todo pasa por `Storage.comprarAccesorio(id, equipar)` / `equiparAccesorio(id)`,
  con precio y nivel del catálogo. `bg-hello-ack` trae `perfil: ["perfil_<id>", …]` con lo que ya tiene.
- Probar (§8, con emuladores y dos navegadores): tocá "Online Ranked" en uno solo → a los 6 s aparece el bot; en los dos a la vez →
  partida real con la barra de jugadores; 💬 en uno → burbuja en el otro; 🔑 Sala en uno y el código en el otro.


## 11.0 Ficha del juego (V27, `js/hub.js` + `css/hub.css`)
- En los juegos con `av: true`, `pages/juego.html` muestra la ficha **antes** de cargar el iframe. No aparece con `?avroom=`, `?room=` ni `?directo=1` (este último lo usan las pruebas).
- Al elegir, `AVPortal.arranque = {modo, n}` agrega `?modo=casual|ranked&jugadores=N` a la URL del juego. **Cada juego tiene que leerlo al arrancar**, al lado de `desafio=1`
  (en AVKit ya está). Sin `modo`, el juego muestra su menú.
- `AV_EXIT_GAME`, Atrás (con confirmación) y `AV_CANCEL_MATCH` durante la búsqueda vuelven a la ficha con un iframe nuevo (vaciar el `src` rompería el historial).
- Juego nuevo: sumá su explicación a `COMO_JUGAR` y, si tiene mesas online de 3 o 4, a `MESAS` (`js/hub.js`). `hub.test.js` recorre los 24.
- `Storage.nivelJuego(u, juegoId)`: nivel y rango calculados desde `stats_juegos`. No se guarda nada y no toca el Elo.
- `m_juegodia` (misión): `juegoDelDia(fecha)` elige el juego y `usuario.diario.juegos[juegoId]` cuenta las partidas de hoy. `premiarPartidaAV` devuelve `misiones` (las recién completadas),
  `nivelJuego` y `subioNivelJuego`.
- Avisos del visor en el mismo archivo: `aro()`, `red(hay)`, `premios(lista)` y `respuestas()` (los 6 emotes de siempre).
- Favoritos de Social: campo `fav` en `friends/{yo}/list/{amigo}`. Burbujas: del perfil ajeno solo se usa el id; el CSS sale de `getChatBubbleCSS`.

## 11.0.1 Navegación y amigos en el inicio (V29, `js/nav.js` + `css/nav.css`)
- `Nav` lo cargan `index.html` y `pages/social.html` (el visor no). `main.js` llama `Nav.entrar(uid)` al mostrar la interfaz y `Nav.seccion(s)` en cada `mostrarSeccion`.
- Historial: como mucho una entrada extra (`history.state.seccion`) arriba de Inicio. Para enlazar una sección desde otra página: `index.html?seccion=tienda`.
- La fila de amigos lee el perfil solo de quien se muestra. Hacia Social se va con `#chat=UID` o `#desafiar=UID`, que valen solo si es amigo.
- Enlace de amigo: `social.html?amigo=UID` (`Social.enlaceAmigo()`). **Nunca manda la solicitud al abrirse**, siempre con un toque. Sin sesión se guarda en `localStorage.altovicio_amigo_pendiente` (24 h).
- `Social.enviarSolicitud` se niega si la persona está en los bloqueados propios; al revés lo corta la regla.

## 11.1 Social: amigos, bloqueos y grupos (V26.3, `js/social.js` + `firebase/firestore.rules`)
- Para escribir (chat, desafío), invitar o agregar a un grupo, la regla mira la lista **del otro**: `friends/{otro}/list/{yo}`. En la propia puede escribir cualquiera, no sirve como prueba.
- `blocks/{uid}/list/{otherUid} = {uid, nombre, at}`: `Social.bloquear` lo crea y en el mismo lote borra amistad y solicitudes. Solo lo lee quien bloqueó.
- Campos y largos de mensajes, invitaciones y grupos están cerrados en las reglas: **si agregás un campo, sumalo ahí y en `reglas/firestore.test.js`**.
- Grupos: hasta 8 altas por escritura (`ALTAS_POR_VEZ`, tope de `exists()` de Firestore). Si se va quien lo maneja, `owner` pasa a `members[0]`. El último borra mensajes y grupo.

## 12. Pruebas automáticas (V22.2, `tests/`)
Corren solas en GitHub con cada pull request a `main` (`.github/workflows/pruebas.yml`, pestaña **Actions** del repo; también a mano
con "Run workflow"). Usan los emuladores de Firebase (Realtime Database y Auth): **nunca tocan la base real**. Un PR con una prueba en rojo
no se tiene que unir hasta arreglarla.
```bash
cd tests && npm ci && npm test
```
- Hace falta Node 22 y Java 21 (para el emulador). La primera vez, fuera de este entorno: `npx playwright install chromium`.
- En GitHub la batería corre en 4 partes a la vez (V54.1, `npm run emu:parte` con `PARTE=1/4`): los archivos se reparten solos, así que una prueba nueva entra sin tocar nada. Si una parte se acerca a los 30 minutos, sumá otra en `pruebas.yml`.
- `npm run estatico` (segundos, sin navegador ni Java): `estatico/catalogo.test.js` revisa el catálogo (ids y nombres sin repetir,
  juegos y portadas que existen, skins de AVKit = `cosmeticos.skin`, kit inyectado al día), el `?v=` de index/visor/Social contra `sw.js`,
  `PRECARGA`, las reglas, las fuentes prohibidas y las claves de localStorage.
- `npm run reglas`: `reglas/database.test.js`, cada caso dice si una lectura/escritura tiene que pasar o ser rechazada.
  **Si cambiás `firebase/database.rules.json`, sumá los casos nuevos acá.**
- `npm run e2e`: Chromium con el sitio servido por `lib/servidor.js` y Firebase apuntando a los emuladores (`lib/navegador.js` sirve el SDK
  de `node_modules` con `useEmulator`, corta fuentes y Firestore y carga las reglas del repo). Archivos:
  `salas.test.js` (Ranked real, trampas, bot, sala con código), `salas-viejas.test.js` (Gartic, Gartic Phone, Impostor, ajedrez),
  `catalogo-visible.test.js` (juegos retirados), `operacion-87.test.js` (táctil, skins, modos y sin conexión), `bots.test.js` (nombre del bot), `elo.test.js` (Casual / Ranked / IA del ajedrez y el Elo), `premios.test.js` (un `bg-score` por partida) y `paginas.test.js` (todas las páginas: sin errores de JS
  ni scroll horizontal en 390×844).
- Juego nuevo: si es del SDK, sumalo a `MESA` en `bots.test.js`; las páginas nuevas de `pages/games/` entran solas en `paginas.test.js`.
- V26.2: `reglas/firestore.test.js` prueba `firestore.rules`. En los e2e Firestore sigue cortado (ranking y perfiles se prueban a mano).
- V26.3: `social.test.js` usa Firestore del emulador (`prepararFirestore()` y `nav.pagina(nombre, { firestore: true })`); en los demás e2e sigue cortado.
- V26.4: `arreglos-v264.test.js` (relojes, Ocho Loco de a 3, Tutti Frutti, sin conexión).
- V29: `navegacion.test.js` (barra, Atrás, amigos en el inicio, enlace de amigo y ▲/▼ del Billar).
- V30: `futbol-chapas.test.js` (en `estatico/` la física y las reglas; en `e2e/` el online real, trampas y ausencias).
- V32: `musica.test.js` (canciones de todos los juegos) y `rompeladrillos.test.js` (estático y e2e).
- V56: `ocho-loco.test.js` (en `estatico/` mazo, registro de acciones, reglas de taller, tinta, bot de siempre y dificultad de las 20 tiradas; en `e2e/` tocar y arrastrar, una tirada entera, cuenta, serie, tinta, mismo celu, skins, récord, premio y tres celulares online).
- V55: `generala.test.js` (en `estatico/` puntajes, reglas de bar, bot de siempre, planes y dificultad de las 20 mesas; en `e2e/` cubilete y dados con el dedo, una mesa entera, cortado, medialuna, tachar, mismo celu, skins, récord y premio).
- V54: `ludo.test.js` (en `estatico/` reglas de siempre y de picnic, terrones, visita y dificultad; en `e2e/` un picnic entero, encargos que se suman, volver a tirar, dos dados, mismo celu, skins, récord y premio).
- V53: `cuatro-en-linea.test.js` (en `estatico/` líneas, reglas de puesto, los 24 acertijos resueltos, dificultad y dónde se decidió; en `e2e/` deslizar, un puesto entero, acertijos, tómbola y truco, repetición, récord y premio).
- V52: `adrian-come.test.js` (en `estatico/` platos, torre, clientes, ayudas del lugar, torneos, dificultad con el bot y los números de los modos de siempre; en `e2e/` deslizar, flechas y Comer a la vez, una noche entera, carta, mouse y teclado, récords viejos y premio).
- V51: `endless-runner.test.js` (en `estatico/` las 20 páginas y sus tres estrellas con el bot, los tres cuerpos, cajones, bichos, pozo, tablas flojas y los números de los modos de siempre; en `e2e/` botones, tocar y deslizar, una página entera, historieta, récords viejos y premio).
- V50: `lluvia-bloques.test.js` (en `estatico/` los 20 fletes y sus tres estrellas con el bot, frágiles, soga, pozo, curva, bultos, clientes y los números de los tres modos de siempre; en `e2e/` botones y gestos, un flete entero, casa, récords viejos y premio).
- V49: `space-shooter.test.js` (en `estatico/` los 20 niveles con el bot y con los 5 juguetes, la cuerda, cada enemigo, regalos, caja, jefes, ayudas del lugar y el Clásico; en `e2e/` arrastrar y caja a la vez, un nivel entero, vitrina, récords viejos y premio).
- V48: `enjambre-estelar.test.js` (en `estatico/` los 20 niveles con el bot, robo y atajada, cada bicho, el sapo, frascos, jefes, Plaga y los números de los modos de siempre; en `e2e/` arrastrar y tocar al sapo a la vez, un nivel entero, galpón, récords viejos y premio).
- V47.1: `qa-v42.test.js` (los 22 juegos rehechos con el marco entero en 360×640 y 390×844, y acostado; pantalla completa sin la función del navegador; perder el nivel 1 sin mandar puntaje y títulos de los menús a 360 y 320 px).
- V47: `raton-fuga.test.js` (en `estatico/` los 20 golpes y la Noche larga terminados por el bot, oído, vista, tapitas, aspiradora, trueno, luz y los números del Clásico; en `e2e/` palanca, dos dedos, un golpe entero, pausa, récords y premio).
- V46: `salta-rana.test.js` (en `estatico/` los 20 cruces terminados por el bot, autos, agua, tren, garza, Sin parar y los números del Clásico; en `e2e/` tocar, deslizar, botones, un cruce entero, pausa, récords y premio).
- V45: `bodeguero.test.js` (en `estatico/` los 49 niveles resueltos, hielo, agua, etiquetas, llevar una caja y pista; en `e2e/` arrastrar, deslizar, deshacer, guardado, Clásico con lo de antes, premio y el botón ☰ de los juegos sin pausa).
- V44: `blackjack.test.js` (en `estatico/` pagos, doblar y dividir, caras, favores, reglas de mesa y dificultad; en `e2e/` táctil, postales, Mesa libre con las fichas de antes, de a dos y premio).
- V43: `trivia.test.js` (en `estatico/` preguntas, rondas, comodines, apuesta, dificultad y mano a mano; en `e2e/` táctil, número, premios, Clásico con el récord de antes, dos dedos y premio).
- V42: `cinco-letras.test.js` (en `estatico/` palabras, marcas, cadena, dos moldes, manchas, pista y guardado; en `e2e/` teclado, estrellas, afiches, palabra del día, Libre, estadísticas viejas y premio).
- V41: `crucigrama.test.js` (en `estatico/` palabras y pistas, cruces, titular, edición del día y ayudas; en `e2e/` escribir, cambiar de sentido, borrar, ayudas, guardado, tapas, calendario, Clásico y premio).
- V40: `sudoku.test.js` (en `estatico/` páginas, trucos, hoja del día, Clásico y pistas; en `e2e/` escribir, lápiz, número fijo, pista, guardado viejo y nuevo, calendario y premio).
- V39: `nonograma.test.js` (en `estatico/` láminas, murales, Clásico, trazo y pista; en `e2e/` arrastrar, cruz, deshacer, guardado, pared, Clásico y premio).
- V38: `buscaminas.test.js` (en `estatico/` tableros sin azar, cámaras, herramientas y guía; en `e2e/` toque, apretar largo, arrastrar, museo, Clásico y premio).
- V37: `snake.test.js` (en `estatico/` mapas, frutas, choques, rodear y dificultad; en `e2e/` botones y dedo, compras viejas, estrellas y premio).
- V36: `rocas-espaciales.test.js` (en `estatico/` rocas, carga, base, jefes y dificultad; en `e2e/` palanca y láser a la vez, taller, estrellas y premio).
- V35: `curvas-locas.test.js` (en `estatico/` choques, salto, cosas y dificultad; en `e2e/` táctil de a uno y de a dos, estrellas, compras y premio).
- V34: `explota-burbujas.test.js` (en `estatico/` mapas, mira, especiales y dificultad; en `e2e/` táctil, estrellas y premio).
- V33: `duelo-paletas.test.js` (en `estatico/` física, tiros y dificultad; en `e2e/` táctil de a uno y de a dos).
- V31: `ultima-vida.test.js` (en `estatico/` mapas, reglas y dificultad; en `e2e/` táctil, guardado y premio).
- V28: `tienda.test.js` (compartidos, devolución, ofertas, buscador y medidas).
- V26.2: `abandono-juegos.test.js` (los 24 juegos con un visor simulado, `conJuego()`), `abandono-visor.test.js` (salir, cerrar la app, cola, hora), `arreglos-juegos.test.js` y `cuentas.test.js`.
