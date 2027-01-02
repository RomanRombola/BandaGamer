// games-data.js — Catálogo AltoVicio
//
// Campos de cada juego:
//   id, nombre, categoria, tags, thumbnail, embed_url, descripcion, tipo ("local" | "emulador"). Solo juegos propios de AltoVicio: los externos (iframe) se sacaron en V15.
//   multi: true      → tiene modo online (badge 🌐)
//   movil: true      → se juega bien con pantalla táctil (badge 📱)
//   nuevo: true      → renovado / nuevo (badge ✨)
//   modos: [...]     → modos con ranking propio: { id, nombre, orden:'desc'|'asc', formato:'num'|'ms'|'seg'|'mov'|'obras' (niveles × 1000 + estrellas) }
//   orden / formato  → valores por defecto para todos los modos del juego
//   jugadores: [...] → etiquetas de jugadores en la tarjeta: "1P", "2P Local", "2-4P", "Online"
//   retirado: true   → fuera del catálogo, el buscador y las invitaciones (V26). Sigue andando por link, favoritos y recientes; para que vuelva, borrar el campo
//   rankingSemanal   → guarda el mejor puntaje de la semana (AV_MATCH_END con score) y muestra el podio de amigos

// V28: cosméticos que se compran UNA vez y valen en todos los juegos del grupo. Lo usan js/storage.js (dueño, precio,
// devolución de repetidos), js/tienda.js y el panel del visor. Juego nuevo con dados o cartas: sumalo a "juegos" y, si es
// del SDK, poné DADOS o MAZOS en sus cosmeticos. Los ids tienen que existir en los temas de cada juego.
const DADOS = [
  { id:"default", nombre:"Dados blancos", precio:0,   colores:["#ffffff","#0f172a"] },
  { id:"gold",    nombre:"Dados dorados", precio:300, colores:["#fef08a","#713f12"] } ];
const MAZOS = [
  { id:"default",   nombre:"AltoVicio", precio:0,   colores:["#0f172a","#38bdf8"] },
  { id:"gold_vip",  nombre:"Oro VIP",   precio:400, colores:["#1c1917","#facc15"] },
  { id:"neon_pink", nombre:"Neón rosa", precio:300, colores:["#2e1065","#f472b6"] } ];
const COMPARTIDOS = {
  dice:      { nombre:"Dados", juegos:["game-061","game-062"], items:DADOS },
  card_back: { nombre:"Mazos", juegos:["game-063","game-044"], items:MAZOS },
};

const juegos = [
  // ── LOCALES (siempre funcionan) ──────────────────────────────────────────
  { id:"game-011", nombre:"Snake", categoria:"arcade", tags:["serpiente","vibora","viborita","clasico","monte","misiones","frutas"], thumbnail:"assets/thumbs/cap-game-011.webp?v=38", embed_url:"games/juego-local-1.html", descripcion:"La víbora del monte misionero: comé guayabas y pitangas, cazá ranas, esquivá yacarés y rodeá al Yaguareté con tu propio cuerpo. 20 tareas en 4 lugares, 4 jefes y el Clásico sin fin.", tipo:"local" , nuevo:true, movil:true,
    modos:[{ id:"monte", nombre:"El monte", formato:"obras" }, { id:"clasico", nombre:"Clásico" }] },
  { id:"game-012", nombre:"Breakout Neon",       categoria:"arcade",       tags:["pelota","ladrillos","retro"],           thumbnail:"assets/thumbs/cap-game-012.webp?v=23", embed_url:"games/juego-local-2.html",  descripcion:"Rompeladrillos neón: 10 niveles + infinitos, bombas, bola de fuego, láser, multibola y el modo Avalancha donde la pared baja sin parar.",                   archivado:"game-038", tipo:"local", nuevo:true, movil:true, modos:[{id:"default",nombre:"Clásico"},{id:"aval",nombre:"Avalancha"}] },
  { id:"game-013", nombre:"Memory Match", retirado:true,        categoria:"puzzle",       tags:["memoria","cartas","parejas"],           thumbnail:"assets/thumbs/cap-game-013.webp?v=23", embed_url:"games/juego-local-3.html",  descripcion:"Encontrá los pares contra reloj: 4 dificultades, 4 temas de cartas, combos y estrellas. Se juega con mouse, teclado o tocando.",                            tipo:"local", nuevo:true, movil:true, modos:[{id:"easy",nombre:"Fácil"},{id:"medium",nombre:"Medio"},{id:"hard",nombre:"Difícil"},{id:"expert",nombre:"Experto"}], orden:"asc", formato:"seg" },
  { id:"game-014", nombre:"Space Shooter",       categoria:"accion",       tags:["naves","disparos","juguetes","avion","oso","jefes","niveles","clasico"], thumbnail:"assets/thumbs/cap-game-014.webp?v=42", embed_url:"games/juego-local-4.html",  descripcion:"Guerra de juguetes a cuerda. A medianoche los juguetes se rebelaron y Botón, un osito de peluche, sale a pararlos en un avión de lata. Juntá llavecitas para no quedarte sin cuerda: 20 niveles, 10 juguetes enemigos, 4 jefes y 5 juguetes para manejar. Más Desfile de jefes y el Clásico.", tipo:"local", nuevo:true, movil:true,
    modos:[{id:"cuarto",nombre:"El cuarto",formato:"obras"},{id:"jefes",nombre:"Desfile de jefes"},{id:"default",nombre:"Clásico"}] },
  { id:"game-015", nombre:"Endless Runner",        categoria:"accion",       tags:["correr","saltar","ciudad","runner","historieta","panadero","niveles","clasico"], thumbnail:"assets/thumbs/cap-game-015.webp?v=45", embed_url:"games/juego-local-5.html", descripcion:"¡La masa madre se escapó! Corré detrás de ella en una historieta de 20 páginas: la fruta te deja liviano y planeás, las facturas te ponen pesado y rompés cajones. Cada página suma un cuadrito. Más los tres de siempre: Clásico, Turbo y Contrarreloj.", tipo:"local", nuevo:true, movil:true, modos:[{id:"historia",nombre:"La historieta",formato:"obras"},{id:"default",nombre:"Clásico"},{id:"turbo",nombre:"Turbo"},{id:"sprint",nombre:"Contrarreloj"}] },
  { id:"game-016", nombre:"2048",           categoria:"puzzle",       tags:["numeros","logica","2048"],              thumbnail:"assets/thumbs/cap-game-016.webp?v=23", embed_url:"games/juego-local-6.html",  descripcion:"Combiná losetas para llegar al 2048. Con swipe mobile.",                   archivado:"game-067", tipo:"local" , nuevo:true, movil:true , modos:[{id:"n4",nombre:"4x4"},{id:"n3",nombre:"3x3"},{id:"n5",nombre:"5x5"},{id:"n6",nombre:"6x6"}] },
  { id:"game-017", nombre:"Lluvia de Bloques", categoria:"puzzle", tags:["bloques","lineas","muebles","mudanza","camion","niveles","clasico"], thumbnail:"assets/thumbs/cap-game-017.webp?v=43", embed_url:"games/juego-local-7.html", descripcion:"Mudanzas El Hornero: cada pieza es un mueble y hay que acomodarlos en el camión de Tino. 20 fletes con vajilla frágil, pozos, curvas y clientes difíciles, una soga para apretar la carga y una casa para ir llenando. Más Maratón, Sprint 40 y Ultra.", tipo:"local", movil:true, nuevo:true,
    modos:[{id:"mudanza",nombre:"Mudanzas",formato:"obras"},{id:"default",nombre:"Maratón"},{id:"sprint",nombre:"Sprint 40",orden:"asc",formato:"ms"},{id:"ultra",nombre:"Ultra 2:00"}] },
  { id:"game-018", nombre:"Buscaminas", categoria:"puzzle", tags:["minas","logica","clasico","arqueologia","reliquias","egipto","museo"], thumbnail:"assets/thumbs/cap-game-018.webp?v=38", embed_url:"games/juego-local-8.html", descripcion:"La expedición del topo Anselmo: levantá las losas seguras, marcá las trampas y sacá la reliquia. 20 excavaciones en 4 lugares, un museo para completar y los tres tableros clásicos. Nunca hace falta adivinar.", tipo:"local" , nuevo:true, movil:true,
    modos:[{ id:"expedicion", nombre:"Expedición", orden:"desc", formato:"obras" }, { id:"facil", nombre:"Principiante", orden:"asc", formato:"seg" }, { id:"medio", nombre:"Intermedio", orden:"asc", formato:"seg" }, { id:"dificil", nombre:"Experto", orden:"asc", formato:"seg" }] },
  { id:"game-019", nombre:"Cinco Letras", categoria:"palabras", tags:["wordle","palabras","adivinar","español","imprenta","afiches"], thumbnail:"assets/thumbs/cap-game-019.webp?v=38", embed_url:"games/juego-local-9.html", descripcion:"La imprenta de Minerva, la pulpa: adiviná la palabra de cinco letras que le falta a cada afiche y mirá cómo sale de la prensa. 20 encargos con palabras en cadena, de a dos y tipos gastados, la palabra del día con calendario y el modo Libre con tu racha.", tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"taller",nombre:"La imprenta",formato:"obras"},{id:"default",nombre:"Mejor racha"}] },
  { id:"game-020", nombre:"¡Adrián Come!",       categoria:"accion",       tags:["atrapar","comida","niveles","esquivar"],          thumbnail:"assets/thumbs/cap-game-020.webp?v=25", embed_url:"games/juego-local-10.html", descripcion:"Adrián puso un puesto de comidas: armá el pedido de cada cliente atrapando lo que cae arriba de una bandeja que se tambalea. Lo que no va, se lo come. 20 noches en la feria, el corso, la costanera y la bailanta, 4 torneos de comer y los modos Clásico, Contrarreloj y Picante.", tipo:"local", nuevo:true, movil:true , modos:[{id:"noches",nombre:"El puesto",formato:"obras"},{id:"default",nombre:"Clásico"},{id:"tiempo",nombre:"Contrarreloj"},{id:"picante",nombre:"Picante"}] },
  { id:"game-022", nombre:"Impostor Online",     categoria:"multijugador", tags:["online","social","palabras","impostor"],thumbnail:"assets/thumbs/cap-game-022.webp?v=24", embed_url:"impostor/index.html",        descripcion:"Uno no sabe la palabra: descubrilo. Modo Clásico o Infiltrado, 1 o 2 impostores, pistas por turno y tabla de puntos. De 3 a 10 jugadores.",       tipo:"local", multi:true , ranking:false },
  { id:"game-024", nombre:"Teléfono Descompuesto", categoria:"multijugador", tags:["online","dibujo","adivinar","cadena","telefono","gartic phone"], thumbnail:"assets/thumbs/cap-game-024.webp?v=24", embed_url:"gartic-phone/index.html", descripcion:"Escribí una frase, otro la dibuja, otro adivina qué es… y al final se ve cómo se deformó. Revelación paso a paso, ❤️ y premios, o arrancá con frases del juego.", tipo:"local", multi:true , ranking:false },

  { id:"game-023", nombre:"Dibujá y Adiviná", categoria:"multijugador", tags:["online","dibujo","adivinar","pictionary","palabras"], thumbnail:"assets/thumbs/cap-game-023.webp?v=24", embed_url:"gartic/index.html", descripcion:"Uno dibuja, los demás adivinan. Balde de pintura, deshacer, pistas de letras, avisos de «¡estás cerca!», reacciones y galería de dibujos al final.", tipo:"local", multi:true, nuevo:true, movil:true, ranking:false },

  // ── Juegos nuevos V3 ────────────────────────────────────────────────────
  { id:"game-025", nombre:"Flappy Bird", retirado:true,        categoria:"accion",     tags:["flappy","vuelo","arcade","habilidad"],          thumbnail:"assets/thumbs/cap-game-025.webp?v=23", embed_url:"games/juego-local-11.html",  descripcion:"Vola entre los tubos sin golpear nada. Simple, adictivo, imposible.",                       tipo:"local" , nuevo:true, movil:true },
  { id:"game-026", nombre:"Duelo de Paletas", categoria:"accion", tags:["tejo","air hockey","mesa de aire","metegol","pong","pelota","2 jugadores","vs"], thumbnail:"assets/thumbs/cap-game-026.webp?v=38", embed_url:"games/juego-local-12.html", descripcion:"La mesa de tejo del club: campeonato contra 8 vecinos con mesa y maña propia, tiros especiales, Rey de la mesa y 2 jugadores en el mismo celu.", tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"copa",nombre:"Campeonato",formato:"obras"},{id:"rey",nombre:"Rey de la mesa"}] },
  { id:"game-027", nombre:"Doodle Jump", retirado:true,        categoria:"accion",     tags:["doodle","plataformas","saltar","infinito"],      thumbnail:"assets/thumbs/cap-game-027.webp?v=23", embed_url:"games/juego-local-13.html",  descripcion:"Saltá de plataforma en plataforma lo más alto posible. Plataformas especiales incluidas.",  tipo:"local" , nuevo:true, movil:true },
  { id:"game-028", nombre:"Rocas Espaciales", categoria:"accion", tags:["asteroids","asteroides","disparos","nave","espacio","mineria","minero","mejoras"], thumbnail:"assets/thumbs/cap-game-028.webp?v=38", embed_url:"games/juego-local-14.html", descripcion:"La cooperativa minera: partí rocas, juntá el mineral que pide la planilla y llevalo a la base antes de quedarte sin aire. 20 turnos, 4 jefes, taller con mejoras y Turno extra sin fin.", tipo:"local" , nuevo:true, movil:true,
    modos:[{ id:"turnos", nombre:"Turnos", formato:"obras" }, { id:"extra", nombre:"Turno extra" }] },
  { id:"game-029", nombre:"Cartas: Guerra y Mayor o Menor", retirado:true,        categoria:"cartas",     tags:["cartas","war","turnos","suerte"],                thumbnail:"assets/thumbs/cap-game-029.webp?v=23", embed_url:"games/juego-local-15.html",  descripcion:"Guerra contra la CPU o Mayor o Menor: arriesgá y sumá puntos con cada acierto.",          tipo:"local" , nuevo:true, movil:true , modos:[{id:"mayormenor",nombre:"Mayor o Menor"},{id:"guerra",nombre:"Guerra (victorias)"}] },
  { id:"game-030", nombre:"Última Vida", categoria:"estrategia", tags:["tower defense","torre","torres","defensa","estrategia","oleadas","gamer"], thumbnail:"assets/thumbs/cap-game-030.webp?v=38", embed_url:"games/juego-local-16.html", descripcion:"Tower defense gamer: defendé la consola con joysticks, coolers y routers. 8 mundos, 7 torres con dos ramas, 5 jefes, campaña con estrellas y modo infinito.", tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"infinito",nombre:"Infinito"},{id:"c0",nombre:"Arcade"},{id:"c1",nombre:"8 Bits"},{id:"c2",nombre:"PC"},{id:"c3",nombre:"Espacio"},{id:"c4",nombre:"Mazmorra"},{id:"c5",nombre:"Ciudad"},{id:"c6",nombre:"Polar"},{id:"c7",nombre:"Servidor"}] },

  // ── Batch V3 ─────────────────────────────────────────────────────────────
  { id:"game-031", nombre:"Geometry Dash", retirado:true,   categoria:"accion",     tags:["geometry","dash","ritmo","plataformas"],    thumbnail:"assets/thumbs/cap-game-031.webp?v=23", embed_url:"games/juego-local-17.html",  descripcion:"Saltá los obstáculos al ritmo en 8 niveles de dificultad creciente + modo infinito. Un solo botón, máxima concentración.",          tipo:"local" , nuevo:true, movil:true , modos:[{id:"l0",nombre:"Nivel 1"},{id:"l1",nombre:"Nivel 2"},{id:"l2",nombre:"Nivel 3"},{id:"l3",nombre:"Nivel 4"},{id:"l4",nombre:"Nivel 5"},{id:"l5",nombre:"Nivel 6"},{id:"l6",nombre:"Nivel 7"},{id:"l7",nombre:"Nivel 8"},{id:"inf",nombre:"Infinito"}] },
  { id:"game-032", nombre:"Simon Says", retirado:true,      categoria:"puzzle",     tags:["simon","memoria","secuencia","colores"],    thumbnail:"assets/thumbs/cap-game-032.webp?v=23", embed_url:"games/juego-local-18.html",  descripcion:"Repetí la secuencia de colores y sonidos. ¿Hasta qué nivel llegás?",            tipo:"local" , nuevo:true, movil:true , modos:[{id:"classic",nombre:"Clásico"},{id:"reverse",nombre:"Inverso"},{id:"chaos",nombre:"Caos"}] },
  { id:"game-033", nombre:"Typing Speed", retirado:true,     categoria:"casual",     tags:["escribir","teclado","velocidad","wpm"],     thumbnail:"assets/thumbs/cap-game-033.webp?v=23", embed_url:"games/juego-local-19.html",  descripcion:"Medí tu velocidad de escritura. Tenés 60 segundos. ¿Cuántas WPM hacés?",        tipo:"local" , nuevo:true, movil:true , modos:[{id:"words60",nombre:"60 s"},{id:"words30",nombre:"30 s"},{id:"words15",nombre:"15 s"},{id:"words120",nombre:"120 s"}] },
  { id:"game-034", nombre:"Trivia", categoria:"puzzle", tags:["trivia","preguntas","cultura","banderas","verdadero o falso","concurso","tele","dos jugadores"], thumbnail:"assets/thumbs/cap-game-034.webp?v=39", embed_url:"games/juego-local-20.html", descripcion:"El Gran Pico, el programa de preguntas del tucán Tito: 20 programas contra dos rivales con banderas, tablero, pistas, números escondidos y una final con apuesta. Ganá 20 premios, jugá un mano a mano de a dos en el mismo celu o el Clásico de 10 preguntas.", tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"programa",nombre:"El Gran Pico",formato:"obras"},{id:"default",nombre:"Clásico"}] },
  { id:"game-035", nombre:"Color Flood", retirado:true,      categoria:"puzzle",     tags:["colores","flood","logica","grilla"],        thumbnail:"assets/thumbs/cap-game-035.webp?v=23", embed_url:"games/juego-local-21.html",  descripcion:"Inundá todo el tablero con un solo color usando la menor cantidad de movimientos.", tipo:"local" , nuevo:true, movil:true , modos:[{id:"s12",nombre:"12x12",orden:"asc",formato:"mov"},{id:"s16",nombre:"16x16",orden:"asc",formato:"mov"},{id:"s20",nombre:"20x20",orden:"asc",formato:"mov"},{id:"daily",nombre:"Diario",orden:"asc",formato:"mov"},{id:"duel",nombre:"Duelo"}] },
  { id:"game-036", nombre:"Piedra Papel Tijera", retirado:true, categoria:"casual",  tags:["rpt","clasico","turnos","cpu"],             thumbnail:"assets/thumbs/cap-game-036.webp?v=23", embed_url:"games/juego-local-22.html",  descripcion:"Piedra, papel o tijera contra la CPU. 7 rondas, primero en 4 gana.",            tipo:"local" , nuevo:true, movil:true },
  { id:"game-037", nombre:"Enjambre Estelar",     categoria:"accion",     tags:["disparos","bichos","insectos","huerta","gallina","oleadas","jefes","mejoras","clasico"],      thumbnail:"assets/thumbs/cap-game-037.webp?v=41", embed_url:"games/juego-local-23.html",  descripcion:"Cayó una estrella en la huerta y los bichos amanecieron gigantes. Con Porota, la gallina de la manguera, cuidá las verduras en 20 niveles: 8 bichos, 4 jefes, el sapo Evaristo y un galpón con mejoras. Más Plaga sin fin y los modos de siempre, Enjambre e Invasores.", tipo:"local", nuevo:true, movil:true,
    modos:[{id:"huerta",nombre:"La huerta",formato:"obras"},{id:"plaga",nombre:"Plaga sin fin"},{id:"default",nombre:"Enjambre"},{id:"inv",nombre:"Invasores"}] },
  { id:"game-038", nombre:"Rompeladrillos",   categoria:"accion",     tags:["arkanoid","pelota","ladrillos","powerups","demolicion","obra"], thumbnail:"assets/thumbs/cap-game-038.webp?v=38", embed_url:"games/juego-local-24.html",  descripcion:"Demolé la ciudad: cortá los apoyos y que se venga todo abajo. 24 obras en 4 zonas, máquinas jefe, bola de demolición y turno sin fin.",       tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"obras",nombre:"Obras",formato:"obras"},{id:"turno",nombre:"Turno sin fin"}] },

  // ── Batch masivo V3.1 ────────────────────────────────────────────────────
  { id:"game-039", nombre:"Ratón a la Fuga",        categoria:"arcade",     tags:["sigilo","raton","gatos","quesos","esconderse","laberinto","clasico"],   thumbnail:"assets/thumbs/cap-game-039.webp?v=39", embed_url:"games/juego-local-25.html",  descripcion:"Doña Nélida, la abuela ratona en pantuflas, roba 20 quesos del mundo para su picada: andá en puntas de pie, distraé a los gatos con tapitas y salí corriendo cuando se despierta la casa. Con Noche larga sin fin y el Clásico de las miguitas.", tipo:"local", nuevo:true, movil:true,
    modos:[{id:"picada",nombre:"La picada",formato:"obras"},{id:"noche",nombre:"Noche larga"},{id:"default",nombre:"Clásico"}] },
  { id:"game-040", nombre:"Curvas Locas", categoria:"accion", tags:["curva","curve fever","achtung","tiza","escuela","patio","multi","local","2 jugadores","colision"], thumbnail:"assets/thumbs/cap-game-040.webp?v=38", embed_url:"games/juego-local-26.html", descripcion:"Tizas en el patio de la escuela: corré, dejá tu raya y no toques ninguna. 8 grados con compañeros y patios distintos, Recreo largo sin fin y 2 jugadores en el mismo celu.", tipo:"local" , nuevo:true, movil:true,
    modos:[{ id:"grados", nombre:"Grados", formato:"obras" }, { id:"recreo", nombre:"Recreo largo" }] },
  { id:"game-041", nombre:"Nonograma", categoria:"puzzle", tags:["picross","logica","mosaico","azulejos","dibujos","clasico"], thumbnail:"assets/thumbs/cap-game-041.webp?v=38", embed_url:"games/juego-local-27.html", descripcion:"El taller de mosaicos de Azulina: pegá los azulejos que piden los números y descubrí el dibujo. 20 láminas a color en 4 lugares, 4 murales gigantes, una pared para colgarlas y el Clásico de 5×5, 10×10 y 15×15. Nunca hace falta adivinar.", tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"taller",nombre:"El taller",orden:"desc",formato:"obras"},{id:"n10",nombre:"10x10",orden:"asc",formato:"seg"},{id:"n5",nombre:"5x5",orden:"asc",formato:"seg"},{id:"n15",nombre:"15x15",orden:"asc",formato:"seg"}], orden:"desc", formato:"obras" },
  { id:"game-042", nombre:"Explota Burbujas", categoria:"puzzle", tags:["burbujas","bubble shooter","disparo","colores","match","gaseosa","frutas"], thumbnail:"assets/thumbs/cap-game-042.webp?v=38", embed_url:"games/juego-local-28.html", descripcion:"La gaseosería: 24 recetas en 4 lugares. Juntá sabores, soltá las tapitas, llená los vasos y sacudí la botella para largar el chorro. Más Barra libre, sin fin.", tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"recetas",nombre:"Recetas",formato:"obras"},{id:"sinfin",nombre:"Barra libre"}] },
  { id:"game-043", nombre:"Crucigrama", categoria:"puzzle", tags:["crucigrama","palabras","español","letras","diario","titular","clasico"], thumbnail:"assets/thumbs/cap-game-043.webp?v=38", embed_url:"games/juego-local-29.html", descripcion:"El Picotazo, el diario de la paloma Pluma: 20 páginas de cocina, el mundo, ciencia y cultura con un titular escondido en cada una, una edición nueva por día con calendario y racha, y el Clásico contra reloj. Más de 500 palabras con pistas propias.", tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"diario",nombre:"El Picotazo",orden:"desc",formato:"obras"},{id:"dia",nombre:"Ediciones del día",orden:"desc",formato:"num"},{id:"default",nombre:"Clásico",orden:"asc",formato:"seg"}], orden:"desc", formato:"obras" },
  { id:"game-044", nombre:"Blackjack", categoria:"casual", tags:["blackjack","cartas","21","veintiuno","barco","crupier","dos jugadores"], thumbnail:"assets/thumbs/cap-game-044.webp?v=39", embed_url:"games/juego-local-30.html", descripcion:"La travesía del Doña Marea: 20 puertos, cada uno con su regla, y cuatro crupieres que se delatan con la cara. Juntá postales, jugá de a dos en el mismo celu o sentate en la Mesa libre de siempre. Las fichas son del juego.", tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"travesia",nombre:"La travesía",formato:"obras"},{id:"default",nombre:"Mesa libre"}] },
  { id:"game-045", nombre:"Maze Runner", retirado:true,          categoria:"puzzle",     tags:["laberinto","maze","logica","niveles"],        thumbnail:"assets/thumbs/cap-game-045.webp?v=23", embed_url:"games/juego-local-31.html",  descripcion:"Laberintos en la oscuridad con tu antorcha: juntá gemas, buscá la llave, sumá tiempo y escapá de las sombras. Cada nivel es más grande.",                  tipo:"local", nuevo:true, movil:true },
  { id:"game-046", nombre:"15 Puzzle", retirado:true,     categoria:"puzzle",     tags:["puzzle","numeros","deslizante","logica"],     thumbnail:"assets/thumbs/cap-game-046.webp?v=23", embed_url:"games/juego-local-32.html",  descripcion:"El puzzle deslizante clásico. Modos 3×3, 4×4 y 5×5 con timer y records.",                    tipo:"local" , nuevo:true, movil:true , modos:[{id:"n4",nombre:"4x4"},{id:"n3",nombre:"3x3"},{id:"n5",nombre:"5x5"}], orden:"asc", formato:"seg" },
  { id:"game-047", nombre:"Fruit Catch", retirado:true,         categoria:"accion",     tags:["atrapar","canasta","frutas","esquivar"],      thumbnail:"assets/thumbs/cap-game-047.webp?v=23", embed_url:"games/juego-local-33.html",  descripcion:"Mové la canasta para atrapar frutas y esquivar las bombas. Cada nivel más rápido.",           tipo:"local" , nuevo:true, movil:true },
  { id:"game-048", nombre:"Torre Apilable", retirado:true,          categoria:"accion",     tags:["saltar","plataformas","altura","infinito"],   thumbnail:"assets/thumbs/cap-game-048.webp?v=23", embed_url:"games/juego-local-34.html",  descripcion:"Juego original: soltá cada bloque justo encima del anterior. Lo que sobresale se corta. ¿Qué tan alto llegás?",        tipo:"local" , nuevo:true, movil:true },

  // ── Batch V3.2 ────────────────────────────────────────────────────────────
  { id:"game-049", nombre:"Sudoku", categoria:"puzzle", tags:["sudoku","logica","numeros","cuaderno","diario","clasico"], thumbnail:"assets/thumbs/cap-game-049.webp?v=38", embed_url:"games/juego-local-35.html", descripcion:"El cuaderno de Punta, el lápiz: 20 páginas con retazos, diagonales, ventanas y números pares, una hoja nueva cada día con calendario y racha, y el Clásico en cuatro dificultades. Las pistas te explican el porqué y nunca hace falta adivinar.", tipo:"local" , nuevo:true, movil:true,
    modos:[{id:"cuaderno",nombre:"El cuaderno",orden:"desc",formato:"obras"},{id:"dia",nombre:"Hojas del día",orden:"desc",formato:"num"},{id:"medio",nombre:"Medio",orden:"asc",formato:"seg"},{id:"facil",nombre:"Fácil",orden:"asc",formato:"seg"},{id:"dificil",nombre:"Difícil",orden:"asc",formato:"seg"},{id:"experto",nombre:"Experto",orden:"asc",formato:"seg"}], orden:"desc", formato:"obras" },
  { id:"game-050", nombre:"Infinite Runner", retirado:true,   categoria:"accion",     tags:["runner","carriles","obstaculos","velocidad"],thumbnail:"assets/thumbs/cap-game-050.webp?v=23", embed_url:"games/juego-local-36.html",  descripcion:"Esquivá obstáculos cambiando de carril. Perspectiva 3D. Cada vez más rápido.",               tipo:"local" , nuevo:true, movil:true },
  { id:"game-051", nombre:"Ajedrez",           categoria:"mesa", tags:["ajedrez","chess","ia","elo","multijugador","online","estrategia"],       thumbnail:"assets/thumbs/cap-game-051.webp?v=23", embed_url:"games/juego-local-37.html",  descripcion:"Ajedrez HD: 4 niveles de IA (ELO 800 a 2100), ELO personal, online 1v1 con código de sala y chat, reloj, pistas y piezas, tableros y fondos para personalizar con VicioCoins. Ranked y desafíos de amigos.",           jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, av:true,
    // skin = tablero. Mismos ids que la tienda propia del juego (bg-buy): lo comprado en un lado sirve en el otro
    cosmeticos:{ skin:[
      { id:"b_pizarra", nombre:"Pizarra Pro",    precio:0,   colores:["#e2e8f0","#334155"] },
      { id:"b_madera",  nombre:"Madera Noble",   precio:80,  colores:["#f3d9b1","#8b5a2b"] },
      { id:"b_cristal", nombre:"Cristal Ártico", precio:140, colores:["#e0f2fe","#0284c7"] },
      { id:"b_marmol",  nombre:"Mármol Real",    precio:160, colores:["#f1ece4","#7c6f64"] },
      { id:"b_neon",    nombre:"Cyber Grid",     precio:200, colores:["#1e293b","#00b4ff"] },
      { id:"b_coral",   nombre:"Arrecife Coral", precio:220, colores:["#ffe8dc","#e0624f"] },
      { id:"b_obsidiana", nombre:"Obsidiana",   precio:240, colores:["#a99ac4","#3b2a5c"] },
      { id:"b_sakura",  nombre:"Sakura",         precio:200, colores:["#fff1f5","#e88aa8"] },
      { id:"b_arena",   nombre:"Dunas",          precio:160, colores:["#f6e3bf","#c98a4b"] } ] } },
  { id:"game-052", nombre:"Whack-a-Mole", retirado:true,      categoria:"accion",     tags:["topo","reflejos","golpear","rapido"],      thumbnail:"assets/thumbs/cap-game-052.webp?v=23", embed_url:"games/juego-local-38.html",  descripcion:"Golpeá los topos que salen de los agujeros. ¡Cuidado con las bombas!",                       tipo:"local" , nuevo:true, movil:true },
  { id:"game-053", nombre:"Piano Tiles", retirado:true,       categoria:"casual",     tags:["piano","musica","ritmo","reflejos"],       thumbnail:"assets/thumbs/cap-game-053.webp?v=23", embed_url:"games/juego-local-39.html",  descripcion:"Tocá las teclas moradas que caen antes de que lleguen al fondo. Con sonido real.",            tipo:"local" , nuevo:true, movil:true , modos:[{id:"arcade",nombre:"Arcade"},{id:"zen",nombre:"Zen"},{id:"classic",nombre:"Clásico",orden:"asc",formato:"ms"}] },
  { id:"game-054", nombre:"Ahorcado",          categoria:"palabras",     tags:["palabras","ahorcado","español","letras"],  thumbnail:"assets/thumbs/cap-game-054.webp?v=23", embed_url:"games/juego-local-40.html",  descripcion:"Ahorcado HD en español: 3 modos, pistas, personajes y escenarios ilustrados, y duelo online contra un amigo con las mismas palabras.",        jugadores:["1P","2P Local","Online"], tipo:"local" , nuevo:true, movil:true, multi:true, av:true,
    modos:[{ id:"classic", nombre:"Clásico" }, { id:"streak", nombre:"Racha" }, { id:"timed", nombre:"Contrarreloj" }],
    cosmeticosNombres:{ skin:"Escenario" },
    // skin = escenario. Mismos ids que la tienda propia del juego (bg-buy)
    cosmeticos:{ skin:[
      { id:"sc_bosque",  nombre:"Bosque Nocturno", precio:0,   colores:["#0f172a","#14532d"] },
      { id:"sc_volcan",  nombre:"Forja Volcánica", precio:120, colores:["#3b1518","#ff6600"] },
      { id:"sc_espacio", nombre:"Base Orbital",    precio:200, colores:["#1a103c","#00b4ff"] } ] } },
  { id:"game-055", nombre:"Billar 8",       categoria:"multijugador", tags:["pool","billar","bolas","8ball","online","versus"], thumbnail:"assets/thumbs/cap-game-055.webp?v=29", embed_url:"games/juego-local-41.html", descripcion:"Billar con física realista, efecto (english) y modo online 1v1. Jugá contra la CPU o contra un amigo con código de sala.", tipo:"local", multi:true },

  // ── V6: adaptados de 90s-games (MIT © 2026 Prateek) y reescritos para AltoVicio ──
  { id:"game-056", nombre:"Bodeguero", categoria:"puzzle",   tags:["sokoban","cajas","logica","clasico","deposito","mapache","hielo"], thumbnail:"assets/thumbs/cap-game-056.webp?v=39", embed_url:"games/juego-local-42.html", descripcion:"Turno noche con Nicanor, el mapache: 20 turnos en el depósito, el frigorífico, el correo y el muelle. Arrastrá las cajas a su marca, deshacé sin límite y descubrí qué había adentro. Trae también los 29 niveles de siempre.", tipo:"local", nuevo:true, movil:true,
    modos:[{id:"turnos",nombre:"Turno noche",formato:"obras"},{id:"default",nombre:"Clásico (estrellas)"}] },
  { id:"game-057", nombre:"Salta Rana",          categoria:"arcade",   tags:["frogger","rana","cruzar","clasico","orquesta","banjo","sapos"],         thumbnail:"assets/thumbs/cap-game-057.webp?v=39", embed_url:"games/juego-local-43.html", descripcion:"Ramona, la rana del banjo, busca a los 20 músicos de la Orquesta del Charco: cruzá la ruta, el arroyo, la estación y la laguna de noche y llevalos al escenario. Con modo Sin parar y el Clásico de los 5 nidos.", tipo:"local", nuevo:true, movil:true,
    modos:[{id:"gira",nombre:"La orquesta",formato:"obras"},{id:"lejos",nombre:"Sin parar"},{id:"default",nombre:"Clásico"}] },
  { id:"game-058", nombre:"Retro Racer Clásico", categoria:"carreras", tags:["autos","carreras","contrarreloj","retro"],   thumbnail:"assets/thumbs/cap-game-058.webp?v=23", embed_url:"games/juego-local-44.html", descripcion:"Carreras pseudo-3D como los arcades de los 90: curvas, lomas, tráfico, nitro y checkpoints por Costa, Desierto y Ciudad Neón.", archivado:"game-071", tipo:"local", nuevo:true, movil:true },
  { id:"game-059", nombre:"8-Bit Quest Clásico", categoria:"aventura", tags:["plataformas","espada","retro","niveles"],    thumbnail:"assets/thumbs/cap-game-059.webp?v=23", embed_url:"games/juego-local-45.html", descripcion:"Plataformas de 8 bits con espada: 6 niveles con bloques sorpresa, monedas, monstruos, plataformas móviles y bandera final.", archivado:"game-068", tipo:"local", nuevo:true, movil:true },
  // ── V16: juegos de mesa con AltoVicio SDK (AV_MATCH_END, salas /rooms, tableros y dados) ──
  // av: true → el visor usa el puente AltoVicio SDK (js/av-portal.js) en lugar de bg-score.
  // cosmeticos: los ids tienen que coincidir con los temas del AltoVicioSDK de cada juego.
  { id:"game-060", sdk:"connect4", nombre:"Cuatro en Línea",  categoria:"mesa", tags:["4 en linea","connect4","fichas","ia","online","2 jugadores"], thumbnail:"assets/thumbs/cap-game-060.webp?v=45", embed_url:"games/cuatro-en-linea.html", descripcion:"Llegó la kermés al barrio: 20 puestos con vecinos, acertijos y tableros con truco, como una tómbola que se da vuelta. Además, el clásico: Ranked online 1 contra 1, de a dos en el mismo celular o contra el bot. Funciona sin internet.", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true,
    modos:[{ id:"victorias", nombre:"Victorias" }, { id:"kermes", nombre:"La Kermés", formato:"obras" }],
    cosmeticos:{ skin:[
      { id:"classic",  nombre:"Clásico",   precio:0,   colores:["#1d4ed8","#ef4444","#facc15"] },
      { id:"obsidian", nombre:"Obsidiana", precio:350, colores:["#18181b","#f59e0b","#e2e8f0"] },
      { id:"cyber",    nombre:"Cyber",     precio:500, colores:["#311042","#06b6d4","#ec4899"] } ] } },
  { id:"game-061", nombre:"Ludo",             categoria:"mesa", tags:["ludo","parchis","dados","fichas","online","2 a 4 jugadores","picnic","bichos"], thumbnail:"assets/thumbs/cap-game-061.webp?v=45", embed_url:"games/ludo.html", descripcion:"Cuatro familias de bichitos corren por el mantel y el primero que llega se queda con la torta. 20 picnics para jugar solo, con hormigueros, mermelada, dos dados y visitas que pisan. Además, el Ludo de siempre de 2 a 4: Ranked online, en el mismo celular o contra bots.", jugadores:["1P","2-4P","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true,
    modos:[{ id:"victorias", nombre:"Victorias" }, { id:"picnic", nombre:"El Picnic", formato:"obras" }],
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Clásico", precio:0,   colores:["#f8fafc","#ef4444","#22c55e","#eab308","#3b82f6"] },
      { id:"neon",    nombre:"Neón",    precio:450, colores:["#1e1b4b","#f43f5e","#10b981","#f59e0b","#06b6d4"] } ],
      dice:DADOS } },
  { id:"game-062", nombre:"Generala",         categoria:"mesa", tags:["generala","dados","bar","cubilete","poker","full","online"], thumbnail:"assets/thumbs/cap-game-062.webp?v=46", embed_url:"games/generala.html", descripcion:"Sacudí el cubilete en la mesa del bar: escalera, full, póker y generala en tres tiros. 20 mesas para jugar solo en 4 bares, contra Beto, Nelly, Cacho, Lidia y el gato Ñato. Además, la Generala de siempre de 2 a 4: Ranked online, en el mismo celular o contra el bot.", jugadores:["1P","2-4P","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true,
    modos:[{ id:"victorias", nombre:"Victorias" }, { id:"ronda", nombre:"La ronda de bares", formato:"obras" }],
    cosmeticos:{ skin:[
      { id:"classic",    nombre:"Paño verde",  precio:0,   colores:["#064e3b","#047857"] },
      { id:"casino_red", nombre:"Casino rojo", precio:300, colores:["#7f1d1d","#b91c1c"] },
      { id:"midnight",   nombre:"Medianoche",  precio:450, colores:["#1e1b4b","#4338ca"] } ],
      dice:DADOS } },
  // ── V19: 5 juegos nuevos con AltoVicio SDK (Ranked por /rooms, Mismo Celu y Solo sin internet) ──
  { id:"game-063", nombre:"Ocho Loco", categoria:"cartas", tags:["cartas","ocho loco","comodin","taller","animales","solo","online","2 a 4 jugadores"], thumbnail:"assets/thumbs/cap-game-063.webp?v=46", embed_url:"games/ocho-loco.html", descripcion:"Un taller de serigrafía, cartas con animales y un pulpo que enloquece todo. 20 tiradas para jugar solo, de 2 a 4 en el mismo celu con reglas a elección, y Ranked online.", jugadores:["1P","2-4P","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true,
    modos:[{ id:"victorias", nombre:"Victorias" }, { id:"taller", nombre:"El Taller", formato:"obras" }],
    cosmeticosNombres:{ skin:"Tapete", card_back:"Dorso de cartas" },
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Pizarra",   precio:0,   colores:["#1e293b","#334155"] },
      { id:"emerald", nombre:"Esmeralda", precio:250, colores:["#064e3b","#059669"] },
      { id:"crimson", nombre:"Carmesí",   precio:300, colores:["#450a0a","#b91c1c"] } ],
      card_back:MAZOS } },
  { id:"game-064", nombre:"Batalla Naval", categoria:"mesa", tags:["batalla naval","barcos","flota","estrategia","online"], thumbnail:"assets/thumbs/hd-game-064.svg?v=20", embed_url:"games/batalla-naval.html", descripcion:"Ubicá tu flota y hundí la del rival antes que él encuentre la tuya. Ranked 1v1, 2 jugadores en el mismo celu con turnos ocultos o contra la IA.", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticosNombres:{ skin:"Radar" },
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Océano",  precio:0,   colores:["#0c4a6e","#0369a1","#64748b"] },
      { id:"stealth", nombre:"Sigilo",  precio:300, colores:["#052e16","#14532d","#4ade80"] },
      { id:"arctic",  nombre:"Ártico",  precio:350, colores:["#1e293b","#334155","#38bdf8"] } ] } },
  { id:"game-065", nombre:"Damas", categoria:"mesa", tags:["damas","checkers","fichas","ia","online","estrategia"], thumbnail:"assets/thumbs/hd-game-065.svg?v=20", embed_url:"games/damas.html", descripcion:"Damas con captura obligatoria, saltos en cadena y dama voladora. Ranked 1v1, 2 jugadores en el mismo celu o contra la IA (fácil y difícil).", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic",       nombre:"Madera",         precio:0,   colores:["#f3d9b1","#8b5a2b","#ef4444"] },
      { id:"obsidian_gold", nombre:"Obsidiana y Oro", precio:350, colores:["#3f3f46","#18181b","#f59e0b"] },
      { id:"cyber",         nombre:"Cyber",          precio:400, colores:["#1e1b4b","#312e81","#06b6d4"] } ] } },
  { id:"game-066", nombre:"Tutti Frutti", categoria:"palabras", tags:["tutti frutti","basta","stop","palabras","letras","online"], thumbnail:"assets/thumbs/hd-game-066.svg?v=20", embed_url:"games/tutti-frutti.html", descripcion:"Sale una letra y hay que completar Nombre, Animal, País, Color y Comida antes del ¡BASTA! 100 puntos si es única, 50 si se repite. De 2 a 4 jugadores.", jugadores:["1P","2-4P","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticosNombres:{ skin:"Planilla" },
    cosmeticos:{ skin:[
      { id:"classic",  nombre:"Clásica",  precio:0,   colores:["#1e293b","#38bdf8","#6366f1"] },
      { id:"notebook", nombre:"Cuaderno", precio:250, colores:["#1c1917","#facc15","#ef4444"] },
      { id:"neon",     nombre:"Neón",     precio:300, colores:["#2e1065","#ec4899","#8b5cf6"] } ] } },
  { id:"game-067", nombre:"2048 Duelo", categoria:"arcade", tags:["2048","numeros","duelo","contrarreloj","online"], thumbnail:"assets/thumbs/hd-game-067.svg?v=20", embed_url:"games/2048.html", descripcion:"El 2048 de siempre y un duelo: las mismas fichas para los dos y gana quien suma más en 2 minutos. Ranked 1v1, 2 jugadores en el mismo celu o clásico sin reloj, con ranking semanal entre amigos.", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic",      nombre:"Clásico",        precio:0,   colores:["#1e293b","#fb923c","#eab308"] },
      { id:"cyber_neon",   nombre:"Cyber Neón",     precio:300, colores:["#2e1065","#06b6d4","#ec4899"] },
      { id:"emerald_gold", nombre:"Esmeralda y Oro", precio:350, colores:["#064e3b","#34d399","#facc15"] } ] } },
  // ── V20: juegos arcade con AVKit V20 (adaptados de 90s-games, licencia MIT) ──
  { id:"game-068", nombre:"8-Bit Quest", categoria:"accion", tags:["plataformas", "run and gun", "retro", "disparos", "online"], thumbnail:"assets/thumbs/hd-game-068.svg?v=20", embed_url:"games/8bit-quest.html", descripcion:"Plataformas de acción estilo run & gun: cruceta táctil, salto, armas mejoradas y niveles nuevos en cada partida. Duelo Ranked por puntaje con el mismo mundo para los dos y récord semanal entre amigos.", jugadores:["1P", "Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Explorador", precio:0, colores:["#22c55e", "#1d4ed8", "#facc15"] },
      { id:"comando", nombre:"Comando", precio:250, colores:["#dc2626", "#1e3a8a", "#ef4444"] },
      { id:"ninja", nombre:"Ninja", precio:300, colores:["#1f2937", "#111827", "#a855f7"] },
      { id:"dorado", nombre:"Leyenda dorada", precio:450, colores:["#eab308", "#92400e", "#ffffff"] } ] } },
  { id:"game-069", nombre:"Chip-Tune Battle", categoria:"accion", tags:["rpg", "duelo", "turnos", "estrategia", "online"], thumbnail:"assets/thumbs/hd-game-069.svg?v=20", embed_url:"games/chip-tune-battle.html", descripcion:"Duelo RPG 1 contra 1 por turnos simultáneos: Atacar, Defender o Especial. Leé a tu rival contra la IA, en el mismo celu o en el Ranked online, con récord semanal.", jugadores:["1P", "2P Local", "Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Héroe 8-bit", precio:0, colores:["#2563eb", "#facc15", "#f97316"] },
      { id:"gameboy", nombre:"Portátil verde", precio:250, colores:["#306230", "#9bbc0f", "#0f380f"] },
      { id:"vapor", nombre:"Vaporwave", precio:300, colores:["#ec4899", "#22d3ee", "#a78bfa"] },
      { id:"samurai", nombre:"Samurái", precio:450, colores:["#b91c1c", "#fbbf24", "#111827"] } ] } },
  { id:"game-070", nombre:"Titan Clash", categoria:"estrategia", tags:["tower defense", "torres", "estrategia", "oleadas", "online"], thumbnail:"assets/thumbs/hd-game-070.svg?v=20", embed_url:"games/titan-clash.html", descripcion:"Tower Defense para el celu: poné torres tocando el mapa, mejoralas y frená oleadas y titanes. Duelo Ranked con el mismo mapa para los dos y récord semanal.", jugadores:["1P", "Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Acero", precio:0, colores:["#64748b", "#38bdf8", "#166534"] },
      { id:"medieval", nombre:"Castillo", precio:250, colores:["#a8a29e", "#dc2626", "#3f6212"] },
      { id:"cyber", nombre:"Ciber", precio:300, colores:["#1e1b4b", "#e879f9", "#1d4ed8"] },
      { id:"desierto", nombre:"Desierto", precio:450, colores:["#d97706", "#fde047", "#ca8a04"] } ] } },
  { id:"game-071", nombre:"Retro Racer", categoria:"arcade", tags:["carreras", "autos", "nitro", "arcade", "online"], thumbnail:"assets/thumbs/hd-game-071.svg?v=20", embed_url:"games/retro-racer.html", descripcion:"Carreras arcade en vertical: acelera solo, esquivá el tránsito, pasá finito para hacer combos y quemá nitro. Duelo Ranked de 90 segundos por la misma ruta.", jugadores:["1P", "Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Rojo clásico", precio:0, colores:["#ef4444", "#ffffff", "#38bdf8"] },
      { id:"taxi", nombre:"Taxi porteño", precio:250, colores:["#facc15", "#111827", "#fb923c"] },
      { id:"neon", nombre:"Neón nocturno", precio:300, colores:["#a855f7", "#22d3ee", "#f0abfc"] },
      { id:"f1", nombre:"Fórmula", precio:450, colores:["#0ea5e9", "#f97316", "#facc15"] } ] } },
  { id:"game-072", nombre:"Bullet Hell", categoria:"arcade", tags:["naves", "shoot em up", "esquive", "jefes", "online"], thumbnail:"assets/thumbs/hd-game-072.svg?v=20", embed_url:"games/bullet-hell.html", descripcion:"Naves y lluvias de balas: la nave sigue tu dedo sin taparse, rozá las balas para sumar y vencé a los jefes. Duelo Ranked con las mismas oleadas.", jugadores:["1P", "Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Interceptor", precio:0, colores:["#e2e8f0", "#3b82f6", "#38bdf8"] },
      { id:"fenix", nombre:"Fénix", precio:250, colores:["#fef3c7", "#ea580c", "#f97316"] },
      { id:"fantasma", nombre:"Fantasma", precio:300, colores:["#c4b5fd", "#4c1d95", "#a78bfa"] },
      { id:"toxica", nombre:"Estela tóxica", precio:450, colores:["#d9f99d", "#15803d", "#84cc16"] } ] } },
  { id:"game-073", nombre:"Apex Predator", categoria:"accion", tags:["supervivencia", "arena", "crecer", "criaturas", "online"], thumbnail:"assets/thumbs/hd-game-073.svg?v=20", embed_url:"games/apex-predator.html", descripcion:"Arena de supervivencia: comé criaturas más chicas, escapá de las grandes y evolucioná hasta Ápex. Mando por arrastre, embestida y Duelo Ranked de 90 segundos.", jugadores:["1P", "Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Coral", precio:0, colores:["#22d3ee", "#cffafe", "#0891b2"] },
      { id:"tigre", nombre:"Tigre", precio:250, colores:["#f97316", "#fed7aa", "#1c1917"] },
      { id:"abisal", nombre:"Abisal", precio:300, colores:["#1e1b4b", "#6366f1", "#a5b4fc"] },
      { id:"dragon", nombre:"Dragón", precio:450, colores:["#16a34a", "#fde047", "#b91c1c"] } ] } },
  { id:"game-074", nombre:"Rhythm Master", categoria:"arcade", tags:["ritmo", "musica", "carriles", "precision", "online"], thumbnail:"assets/thumbs/hd-game-074.svg?v=20", embed_url:"games/rhythm-master.html", descripcion:"Ritmo musical con 4 carriles táctiles: tres canciones chiptune, precisión al milisegundo y combos. Duelo Ranked con la misma canción y récord semanal.", jugadores:["1P", "Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Arcade", precio:0, colores:["#f43f5e", "#facc15", "#22c55e", "#38bdf8"] },
      { id:"synth", nombre:"Synthwave", precio:250, colores:["#f0abfc", "#c084fc", "#818cf8", "#22d3ee"] },
      { id:"lava", nombre:"Lava", precio:300, colores:["#fde047", "#fb923c", "#ef4444", "#be123c"] },
      { id:"matrix", nombre:"Matrix", precio:450, colores:["#bbf7d0", "#4ade80", "#16a34a", "#a3e635"] } ] } },
  { id:"game-075", nombre:"Cyber Breach", categoria:"estrategia", tags:["hackeo", "puzzle", "red", "neon", "online"], thumbnail:"assets/thumbs/hd-game-075.svg?v=20", embed_url:"games/cyber-breach.html", descripcion:"Puzzle de hackeo: abrite paso por la red hasta el CORE, esquivando firewalls y virus antes de que te rastreen. Duelo Ranked con la misma red para los dos.", jugadores:["1P", "Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"classic", nombre:"Azul eléctrico", precio:0, colores:["#38bdf8", "#22c55e", "#f472b6"] },
      { id:"rojo", nombre:"Alerta roja", precio:250, colores:["#f87171", "#fbbf24", "#f43f5e"] },
      { id:"ghost", nombre:"Fantasma", precio:300, colores:["#c084fc", "#f0abfc", "#22d3ee"] },
      { id:"terminal", nombre:"Terminal", precio:450, colores:["#86efac", "#22c55e", "#facc15"] } ] } },
  { id:"game-076", nombre:"Reacción en Cadena", categoria:"estrategia", tags:["reaccion en cadena","chain reaction","atomos","explosiones","estrategia","online"], thumbnail:"assets/thumbs/cap-game-076.webp?v=25", embed_url:"games/reaccion-en-cadena.html", descripcion:"Sumá átomos a tus casillas hasta que exploten y conquisten las de al lado: las explosiones se encadenan y dan vuelta el tablero en un segundo. De 2 a 4 en el mismo celu, contra la IA o Ranked 1v1.", jugadores:["1P","2-4P","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticos:{ skin:[
      { id:"neon",    nombre:"Neón",    precio:0,   colores:["#1a1640","#ff4d6d","#22d3ee"] },
      { id:"lava",    nombre:"Lava",    precio:250, colores:["#2a120c","#5c2414","#ff4d6d"] },
      { id:"oceano",  nombre:"Océano",  precio:300, colores:["#08263d","#0f4466","#22d3ee"] },
      { id:"galaxia", nombre:"Galaxia", precio:450, colores:["#05040e","#3b2d73","#a78bfa"] } ] } },
  { id:"game-077", nombre:"Mina de Cristales", categoria:"puzzle", tags:["cristales","gemas","match 3","tres en linea","combinar","puzzle","online"], thumbnail:"assets/thumbs/cap-game-077.webp?v=25", embed_url:"games/mina-de-cristales.html", descripcion:"Uní 3 o más cristales y armá cadenas con rayos, bombas y prismas. Niveles, contrarreloj, por turnos contra la IA o en el mismo celu, y Duelo Ranked con la misma mina para los dos.", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticosNombres:{ skin:"Mina" },
    cosmeticos:{ skin:[
      { id:"amatista", nombre:"Amatista",    precio:0,   colores:["#2a1656","#8b5cf6","#f43f5e"] },
      { id:"glaciar",  nombre:"Glaciar",     precio:250, colores:["#0e4a6e","#7dd3fc","#5eead4"] },
      { id:"volcan",   nombre:"Volcán",      precio:300, colores:["#6b1d10","#fb923c","#fde047"] },
      { id:"dorada",   nombre:"Mina dorada", precio:450, colores:["#5b430d","#facc15","#10b981"] } ] } },
  { id:"game-078", nombre:"Maratón de Cuentas", categoria:"puzzle", tags:["matematica","cuentas","calculo mental","sumas","tablas","multiplicar","carrera","online"], thumbnail:"assets/thumbs/cap-game-078.webp?v=25", embed_url:"games/maraton-de-cuentas.html", descripcion:"Cada cuenta bien resuelta es un kilómetro. Maratón con vidas, contrarreloj, carrera cara a cara en el mismo celu, contra la IA y Duelo Ranked con las mismas cuentas para los dos.", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticosNombres:{ skin:"Circuito" },
    cosmeticos:{ skin:[
      { id:"parque", nombre:"Parque",          precio:0,   colores:["#38a8e8","#4d9e54","#d9633f"] },
      { id:"playa",  nombre:"Costanera",       precio:250, colores:["#ff8a5c","#2aa5b8","#efcf8b"] },
      { id:"ciudad", nombre:"Ciudad de noche", precio:350, colores:["#120c38","#6b2a86","#a3e635"] },
      { id:"nieve",  nombre:"Montaña nevada",  precio:450, colores:["#5b8fd6","#eef6ff","#f97316"] } ] } },
  { id:"game-079", nombre:"Gran Ola", categoria:"arcade", tags:["surf","olas","mar","tsunami","trucos","carrera","un dedo","online"], thumbnail:"assets/thumbs/cap-game-079.webp?v=25", embed_url:"games/gran-ola.html", descripcion:"Surf con un solo dedo: bajá la ola con peso, volá desde la cresta y hacé giros. Escapá del tsunami, corré contra la IA o cara a cara en el mismo celu, y Duelo Ranked en el mismo mar.", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticosNombres:{ skin:"Mar" },
    cosmeticos:{ skin:[
      { id:"tropical",  nombre:"Tropical",        precio:0,   colores:["#1c9be6","#1fc3d6","#fde047"] },
      { id:"atardecer", nombre:"Atardecer",       precio:250, colores:["#4b2a86","#ffb067","#f0708a"] },
      { id:"noche",     nombre:"Noche brillante", precio:350, colores:["#030816","#0e7490","#5eead4"] },
      { id:"hielo",     nombre:"Mar de hielo",    precio:450, colores:["#6b8fbd","#f3f8ff","#f97316"] } ] } },
  { id:"game-080", nombre:"Enchufados", categoria:"puzzle", tags:["cables","conectar","unir colores","logica","luz","puzzle","tranquilo","online"], thumbnail:"assets/thumbs/cap-game-080.webp?v=25", embed_url:"games/enchufados.html", descripcion:"Se cortó la luz: uní cada par de enchufes sin cruzar los cables hasta llenar el tablero y prendé el barrio. Con reloj o tranquilo, cara a cara en el mismo celu, contra la IA y Duelo Ranked.", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticosNombres:{ skin:"Tablero" },
    cosmeticos:{ skin:[
      { id:"noche",    nombre:"Barrio de noche",  precio:0,   colores:["#0b1026","#3a4783","#facc15"] },
      { id:"taller",   nombre:"Taller",           precio:250, colores:["#2a1609","#a5652f","#4a2a14"] },
      { id:"plano",    nombre:"Plano azul",       precio:300, colores:["#0a3a6b","#5b9bd3","#e0f2fe"] },
      { id:"circuito", nombre:"Plaqueta dorada",  precio:450, colores:["#04231a","#177a56","#d4af37"] } ] } },
  // V26: run & gun propio. apaisado: el visor también ocupa toda la pantalla con el celu acostado.
  { id:"game-081", nombre:"Operación 87", categoria:"accion", tags:["run and gun","disparos","retro","8 bits","jefes","plataformas","cooperativo","arcade","online"], thumbnail:"assets/thumbs/cap-game-081.webp?v=29", embed_url:"games/operacion-87.html", descripcion:"Acción de cartucho, como en 1987: cruzá la selva, el puerto y la base enemiga corriendo, saltando y disparando en 8 direcciones: 4 misiones con jefe, 5 armas que se mejoran, cooperativo en el mismo aparato y duelos online con Casual y Ranked separados.", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true, rankingSemanal:true, apaisado:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticosNombres:{ skin:"Uniforme" },
    cosmeticos:{ skin:[
      { id:"brigada", nombre:"Brigada 87",         precio:0,   colores:["#2f7fd6","#ff5a36","#ffe66b"] },
      { id:"neon",    nombre:"Neón ácido",         precio:250, colores:["#e0319b","#7a1670","#27f5c8"] },
      { id:"sombra",  nombre:"Comando sombra",     precio:300, colores:["#4a5268","#c81e3a","#ff7a5c"] },
      { id:"dorado",  nombre:"Armadura dorada",    precio:450, colores:["#e8b030","#ffffff","#6be6ff"] },
      { id:"fosforo", nombre:"Monitor de fósforo", precio:500, colores:["#031a0a","#0f8a37","#19e65c"] } ] } },
  { id:"game-082", nombre:"Fútbol de Chapas", categoria:"deportes", tags:["futbol","chapas","tapitas","tactico","formaciones","turnos","goles","mesa","online"], thumbnail:"assets/thumbs/cap-game-082.webp?v=37", embed_url:"games/futbol-chapas.html", descripcion:"Fútbol de mesa por turnos simultáneos: elegí tu formación, apuntá hasta 3 chapas en secreto y mirá cómo se mueve todo junto. El primero en hacer 3 goles gana. Contra la IA, de a 2 en el mismo celu y online Casual o Ranked.", jugadores:["1P","2P Local","Online"], tipo:"local", multi:true, movil:true, nuevo:true, av:true,
    modos:[{ id:"victorias", nombre:"Victorias" }],
    cosmeticosNombres:{ skin:"Cancha" },
    cosmeticos:{ skin:[
      { id:"cesped",  nombre:"Césped",          precio:0,   colores:["#2f8f4e","#eafbef","#2563eb"] },
      { id:"potrero", nombre:"Potrero",         precio:250, colores:["#b98555","#fff3df","#0f766e"] },
      { id:"futsal",  nombre:"Futsal",          precio:250, colores:["#d9a35f","#1f3a68","#1d4ed8"] },
      { id:"playa",   nombre:"Playa",           precio:300, colores:["#f0d9a0","#1593b0","#e0531f"] },
      { id:"nieve",   nombre:"Nevada",          precio:350, colores:["#e8f1f8","#4f83ad","#1e40af"] },
      { id:"noche",   nombre:"Noche iluminada", precio:450, colores:["#101a3a","#5eead4","#db2777"] } ] } },
];

// Los que se muestran: sin versiones viejas (archivado) ni retirados
const enCatalogo = j => !j.archivado && !j.retirado;

if (typeof module !== "undefined") module.exports = { juegos, enCatalogo, COMPARTIDOS };
