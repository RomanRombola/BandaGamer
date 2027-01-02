# AltoVicio — Changelog

## 🎨 V56 — Ocho Loco: el taller de serigrafía

`pages/games/ocho-loco.html` (`game-063`), rehecho dentro del plan de identidad: papel crema, tintas planas, tramas de puntos y una base de corte como mesa.

- **Cartas ilustradas**: cada color es un animal (gallo rojo, tigresa amarilla, yacaré verde, ballena azul) y el pulpo Ocho está en los comodines. Así se distinguen sin depender solo del color.
- **La mano se ordena sola**, las cartas que no van se oscurecen, y se juega tocando o arrastrando a la mesa. El mazo también se toca.
- **El Taller, para jugar solo**: 20 tiradas en 4 lugares contra Ronco, Mandarina, Yaca, Marea y Ocho, que juegan distinto. Cada una imprime un afiche y tiene dos encargos, que se pueden cumplir en partidas distintas.
- **Tres reglas de taller**: ochos locos, la cuenta se suma (+2 sobre +2) y en serie (los números iguales salen juntos). También en el mismo celu.
- **Frascos de tinta** para pintar una carta del color de la mesa. Se gana uno cuando te hacen robar.
- **Cinco temas de funk**, sonidos nuevos y botón de sonido con tres estados. Velocidad x2 contra la máquina.
- **Online, Ranked y Casual sin cambios**: mismas reglas, reloj, mensajes, bot y Elo. Los tapetes y dorsos de la tienda conservan id, precio y colores.
- Portada nueva y tabla nueva en el ranking ("El Taller").

Pruebas nuevas: `estatico/ocho-loco.test.js` y `e2e/ocho-loco.test.js`. Sin cambios en las reglas de Firebase.

## 🎲 V55 — Generala: la mesa del bar

`pages/games/generala.html` (`game-062`), rehecho dentro del plan de identidad: madera, paño, filete porteño y parroquianos dibujados.

- **Cubilete de verdad**: si lo mantenés apretado, sacude; al soltarlo, los dados ruedan por el paño en 3D. Los que tocás van a la repisa.
- **La ronda de bares, para jugar solo**: 20 mesas en 4 bares contra Beto, Nelly, Cacho, Lidia y el gato Ñato, que juegan distinto. Cada mesa da un posavasos y tiene dos encargos, que se pueden cumplir en partidas distintas.
- **Tres reglas de bar**: ases comodines, el pedido del mozo (una casilla paga 10 más en cada ronda) y seis dados. También en el mismo celu.
- **Cortado y medialuna**: un tiro extra y dar vuelta un dado. Se gana un cortado al tachar y una medialuna con una servida.
- **Planilla nueva**, entera abajo y al alcance del pulgar, con lo que vale cada casilla y los puntos de los rivales. Tachar pide un segundo toque.
- **Cinco milongas** con bandoneón (instrumento nuevo en `kit/musica.js`), sonidos nuevos y botón de sonido con tres estados.
- **Online, Ranked y Casual sin cambios**: mismas reglas, reloj, mensajes, bot y Elo. Los paños y dados de la tienda conservan id, precio y colores.
- Portada nueva y tabla nueva en el ranking ("La ronda de bares").

Pruebas nuevas: `estatico/generala.test.js` y `e2e/generala.test.js`. Sin cambios en las reglas de Firebase.

## 🔧 V54.1 — Pruebas de GitHub en 4 partes

La batería pasaba los 30 minutos de límite y GitHub la cortaba. Ahora corre repartida en 4 partes a la vez, con las mismas pruebas. El sitio no cambia.

## 🐞 V54 — Ludo: el mantel de picnic

`pages/games/ludo.html` (`game-061`), rehecho dentro del plan de identidad. Todo está bordado en paño sobre un mantel a cuadros, y en el centro hay una torta.

- **Las fichas son bichitos**: vaquitas, grillos, abejas y escarabajos. Duermen en su casa, saltan, se asustan si los persiguen, hablan y salen volando cuando los comen. Se distinguen por la forma, no solo por el color.
- **El Picnic, para jugar solo**: 20 picnics en 4 lugares contra Chirri, Melina y Torito, que juegan distinto. Cada uno suma una comida a la canasta y tiene dos encargos, que se pueden cumplir en partidas distintas.
- **Reglas de picnic**: hormigueros que adelantan, mermelada que pega, dos dados para elegir uno y una visita (perro, sapo, gata o carpincho) que pisa una casilla avisada por ronda. También en el mismo celu.
- **Terrones de azúcar** para volver a tirar. Se gana uno si te comen o si pasás tres tiradas sin jugar.
- **Se ve a dónde va cada ficha** antes de moverla, con aviso si queda en peligro. Se puede tocar la ficha o la casilla.
- **Dado en 3D** con sus seis caras y botón de ritmo para acelerar a los bots.
- **Cinco temas de ukelele** (instrumento nuevo en `kit/musica.js`) y botón de sonido con tres estados.
- **Online, Ranked y Casual sin cambios**: mismas reglas, reloj, mensajes, bot y Elo. Los tableros y dados de la tienda conservan id, precio y colores.
- Portada nueva y tabla nueva en el ranking ("El Picnic").
- Cuatro en Línea: la vista previa del catálogo muestra el tablero más grande.

Pruebas nuevas: `estatico/ludo.test.js` y `e2e/ludo.test.js`. Sin cambios en las reglas de Firebase.

## 🎪 V53 — Cuatro en Línea: la kermés del barrio

`pages/games/cuatro-en-linea.html` (`game-060`), primer juego online del plan de identidad. Lona a rayas, banderines, madera pintada y fichas con dibujo (estrella y flor, para distinguirlas sin depender del color).

- **La Kermés, para jugar solo**: 20 puestos en 4 lugares con 12 vecinos que juegan y hablan distinto, hasta llegar al lorito invicto. Tres estrellas por puesto.
- **3 reglas de puesto**: el caballito de la calesita tapa una columna por jugada, la tómbola da media vuelta cada 8 fichas y en "El truco" se puede sacar una ficha propia de abajo. También se juegan de a dos en el mismo celu.
- **24 acertijos** de "ganá en 2 o 3 jugadas", cada uno con una sola primera jugada buena.
- **El lorito da pistas** y se puede volver atrás (las dos cosas cuestan estrella). El bot fácil avisa dónde te ganan.
- **Ver la partida** al terminar, en todos los modos: paso a paso, y la lupa muestra dónde se decidió.
- **Deslizar para apuntar**: se ve dónde cae la ficha y se suelta al levantar el dedo. También anda con teclado.
- **Seis temas de organito** y botón de sonido con tres estados: todo, sin música, nada.
- **Online, Ranked y Casual sin cambios**: mismas reglas, 20 segundos por jugada, mismos mensajes, bot y Elo. Los tres tableros de la tienda conservan id, precio y colores.
- Portada nueva y tabla nueva en el ranking ("La Kermés").

Pruebas nuevas: `estatico/cuatro-en-linea.test.js` y `e2e/cuatro-en-linea.test.js`. Sin cambios en las reglas de Firebase.

## 🍔 V52 — ¡Adrián Come!: el puesto de Adrián

`pages/games/juego-local-10.html` (`game-020`), rehecho dentro del plan de identidad: ahora es un afiche de bailanta en tinta flúor. Adrián puso un puesto de comidas, con un problema: se come la mercadería.

- **Armás el pedido en una bandeja**: atrapás los ingredientes en orden y los llevás al cliente. La torre se tambalea de verdad: con tirones se cae, despacio aguanta.
- **Lo que no va, se come** con un botón. Pero la panza llena te hace lento por un rato.
- **20 noches en 4 lugares**: la feria, el corso, la costanera y la bailanta, con globos, espuma que patina, viento, gaviotas ladronas, parlantes que hacen rebotar la comida y dos clientes a la vez.
- **16 platos**, del choripán a El Mostro, de nueve pisos.
- **4 torneos de comer** contra Kilo, Doña Fideo, Tía Pancha y El Flaco Pozo.
- **Estrellas**: una por terminar, otra porque nadie se enoje (o por ganar con ventaja) y otra por el encargo de la noche.
- **La carta**: cada noche terminada suma un plato y cada torneo, una copa.
- **Clásico, Contrarreloj y Picante** siguen con las mismas reglas, puntajes y récords, a pantalla completa con el celular parado.
- Se maneja deslizando el dedo o con flechas grandes. En la compu, con el mouse o el teclado.
- Seis cumbias, una por lugar.
- La caja de papas del dibujo compartido (también sale en Endless Runner) ahora es a rayas.

**Reglas de Firebase**: sin cambios. Pruebas: `estatico/adrian-come.test.js` y `e2e/adrian-come.test.js`. Caché en `?v=45` y `altovicio-v45`.

## 🥖 V51 — Endless Runner: la masa madre se escapó

`pages/games/juego-local-5.html` (`game-015`), rehecho dentro del plan de identidad: ahora es una historieta en tinta y puntos de imprenta. Beto Bizcocho, panadero, corre detrás de la Masa, su masa madre viva, que se escapó por la ventana y crece en cada capítulo.

- **El peso sirve para los dos lados**: con fruta quedás liviano, saltás tres veces y planeás; con facturas quedás pesado, rompés cajones y caés de panzazo, pero las tablas flojas se hunden.
- **20 páginas en 4 lugares**: el barrio, el parque de diversiones, la rambla y la montaña, con camas elásticas, abejas, autitos, chorros, gaviotas, aerosillas y bolas de nieve.
- **4 persecuciones** a la Masa, juntando la harina que se le cae. En la última, te corre ella.
- **Estrellas**: una por terminar, otra por los 3 panes y otra por el encargo de la página.
- **La historieta**: cada página terminada dibuja un cuadrito, 20 en total.
- **Tres vidas** por página, y un globo te saca de los pozos.
- **Clásico, Turbo y Contrarreloj** siguen con las mismas reglas, puntajes y récords, ahora a pantalla completa con el celular parado (antes se veían en una tirita).
- Dos botones grandes, Saltar y Agacharse. También se puede tocar la escena para saltar y deslizar para abajo.
- Seis canciones de rock.

**Reglas de Firebase**: sin cambios. Pruebas: `estatico/endless-runner.test.js` y `e2e/endless-runner.test.js`. Caché en `?v=44` y `altovicio-v44`.

## 🚚 V50 — Lluvia de Bloques: Mudanzas El Hornero

`pages/games/juego-local-7.html` (`game-017`), rehecho dentro del plan de identidad: el tablero es la caja de un camión con fileteado porteño y cada pieza es un mueble. Lo maneja Tino, un hornero con gorra que carga las casas de otros para armar la suya.

- **20 fletes en 4 lugares**: la casa de la abuela, la oficina, la ruta y la mansión, con pedidos distintos (filas, cajas frágiles, filas con cierto mueble, contra reloj).
- **Lo frágil se rompe** si soltás un mueble de golpe encima: la sombra se pone roja para avisar.
- **Cosas que pasan cada tantos muebles**, siempre con la cuenta a la vista: suben bultos de abajo, el camión agarra un pozo y la carga baja, o dobla y todo se corre de costado.
- **La soga**: se carga embalando filas; al usarla aprieta toda la carga y tapa los huecos.
- **Muebles raros** en la mansión (banquito, mesita, piano de 5 lugares y bañadera) y siguientes tapados con sábana.
- **4 clientes difíciles**: Doña Perla, el Licenciado Bermúdez, El Colo y La Condesa Ludmila, que cambia de idea en el aire.
- **La casa nueva**: cada flete le deja a Tino un mueble, 20 en total.
- **Estrellas**: una por terminar, otra por no pasarse de muebles y otra por el encargo del flete.
- **Maratón, Sprint 40 y Ultra** siguen con las mismas reglas, puntajes y récords. Los carteles están en español.
- Guardar ahora es un botón grande al costado, y abajo hay cinco: mover, soltar y girar para los dos lados. Los gestos siguen igual.
- Cinco canciones.

**Reglas de Firebase**: sin cambios. Pruebas: `estatico/lluvia-bloques.test.js` y `e2e/lluvia-bloques.test.js`. Caché en `?v=43` y `altovicio-v43`.

## 🗑️ V49.1 — Piedra Papel Tijera, fuera del catálogo

Pedido de Román: `game-036` queda con `retirado: true`. No sale más en el lobby, el buscador ni las invitaciones. Los récords y el progreso no se borran, y el link directo sigue andando. Para que vuelva, alcanza con borrar ese campo.

## 🧸 V49 — Space Shooter: guerra de juguetes a cuerda

`pages/games/juego-local-4.html` (`game-014`), rehecho dentro del plan de identidad: a medianoche los juguetes viejos del cuarto se rebelaron, y Botón, un osito de peluche, sale a pararlos en su avión de lata.

- **El avión anda a cuerda**: se gasta sola y se recarga con las llavecitas que sueltan los enemigos. Con más cuerda disparás más; con la cuerda llena quedás "a toda cuerda" unos segundos. Pasar cerquita de una bala también carga.
- **20 niveles en 4 lugares**: la alfombra con calles pintadas, el escritorio, la bañadera y el altillo. Algunos tienen ventilador que empuja, desagüe que chupa o la luz cortada.
- **10 juguetes enemigos**: aviones de papel, paracaidistas, tanques, trompos, cubos de letras, autitos, pelotas, dentaduras, patitos y robots, que también se quedan sin cuerda.
- **4 jefes**: Locomotora Berta, Mono Platillero, Pato Bautista y General Cascanueces.
- **5 juguetes para manejar**, que se abren con estrellas: avión de lata, cohete, helicóptero, barrilete y plato volador. Cada uno dispara distinto.
- **Caja sorpresa** (botón): salta el osito con resorte y limpia la pantalla. Los globos traen regalos: imán, tapa de olla, copilotos, cuerda o una caja más.
- **Estrellas**: una por terminar, otra por juntar los 3 botones dorados y otra por recibir un golpe como máximo.
- **Desfile de jefes**: uno atrás del otro, cada vez más bravos.
- **Clásico**: el de siempre, con sus números y tu récord. Arreglado: a los 1,5 s del aviso de "Jefe" se largaba además la oleada siguiente; ahora el jefe viene solo.
- Cinco canciones para orquesta chica.

**Reglas de Firebase**: sin cambios. Pruebas: `estatico/space-shooter.test.js` y `e2e/space-shooter.test.js`. Caché en `?v=42` y `altovicio-v42`.

## 🐞 V48 — Enjambre Estelar: la huerta de Porota

`pages/games/juego-local-23.html` (`game-037`), rehecho dentro del plan de identidad: una estrella cayó en la huerta y los bichos amanecieron gigantes. Ahora es en vertical, con aspecto de sobre de semillas antiguo.

- **20 niveles en 4 lugares**: la quinta, el maizal, el invernadero y el panal de noche.
- **Hay que cuidar 6 verduras**: los bichos bajan, las arrancan y se las llevan. Si los bajás a tiempo, la verdura cae en paracaídas y la tenés que atajar.
- **8 bichos que se portan distinto**: hormigas, vaquitas con coraza, langostas que saltan, polillas que te frenan con polvo, arañas que bajan por el hilo, pulgones que se dividen, avispas que te apuntan y luciérnagas que explotan. Entran en 10 formaciones que giran, laten y se mecen.
- **El sapo Evaristo**: se carga con cada bicho, y al tocarlo se come a los más peligrosos de un lengüetazo y devuelve las verduras.
- **4 jefes**: Isoca Ramona, Cascarudo Anselmo, Doña Tela y Reina Zulema.
- **4 frascos** (ají, jabón, choclo y cerca) y un **galpón** con 6 mejoras, que se pagan con los vales que da cada nivel y cada estrella.
- **Plaga sin fin**: oleadas al azar y un jefe cada seis, con la misma carretilla para todos.
- **Enjambre e Invasores** siguen, con sus velocidades, sus puntos y tu récord. Los dibujos ahora son los bichos de la huerta.
- El dedo arrastra la carretilla desde cualquier lado de la pantalla y dispara sola. Cinco canciones de surf rock.

**Reglas de Firebase**: sin cambios. Pruebas: `estatico/enjambre-estelar.test.js` y `e2e/enjambre-estelar.test.js`. Caché en `?v=41` y `altovicio-v41`.

## 🔧 V47.1 — Arreglos del QA de V42

- **El juego entra entero en el celular** (`css/styles.css`, `pages/juego.html`): en los juegos sin SDK el marco quedaba 121 px fuera de la pantalla. Ahora abre a pantalla completa con una barra fina, como los del SDK. El ranking y los amigos siguen abajo, a un toque de 👥. Con el celular acostado se salía más de 200 px en **todos** los juegos, también en los del SDK: arreglado.
- **Pantalla completa en iPhone**: antes abría el juego en otra pestaña, fuera del portal, y no guardaba récord ni monedas. Ahora agranda el mismo marco, sin recargar la partida, con un botón para salir en su propia franja.
- **Perder sin haber pasado ningún nivel ya no es un récord** (Snake, Duelo de Paletas, Rocas Espaciales, Rompeladrillos, Curvas Locas y Explota Burbujas): no se manda ningún puntaje hasta completar el primer nivel. Los "Recién empieza" que ya estaban en el ranking no se muestran más.
- **Títulos de los menús**: "ROMPELADRILLOS" se salía de la tarjeta. El arreglo está en el BG Kit y vale para todos los juegos, hasta en pantallas de 320 px.

**Reglas de Firebase**: sin cambios. Prueba nueva: `e2e/qa-v42.test.js`. Caché en `?v=40` y `altovicio-v40`.

## 🧀 V47 — Ratón a la Fuga: la picada de Doña Nélida

`pages/games/juego-local-25.html` (`game-039`), rehecho dentro del plan de identidad: una casa a medianoche y una abuela ratona en pantuflas que roba quesos para su picada. Ahora es un juego de sigilo.

- **20 golpes en 4 lugares**: la cocina, la despensa, el sótano y el altillo. Hay que llegar al queso y volver a la cuevita; cuando lo agarrás, **se despierta la casa**.
- **Los gatos ven y oyen de verdad**: se ve lo que mira cada uno. En puntas de pie no escuchan, corriendo sí; las tablas flojas crujen y las alfombras callan.
- **Almohadón** duerme, **Sargento** hace la ronda y **Condesa** se queda mirando para todos lados. **Pelusa**, la aspiradora, no ve ni oye, pero si te toca te saca… y tapa tu ruido.
- **Tres tapitas** por golpe para distraerlos o desarmar trampas, repasadores para esconderse, cortes de luz (ven menos) y truenos (no escuchan).
- **20 quesos que existen**, cada uno con su país y un dato, en "La picada". Tres aceitunas por golpe para la tercera estrella.
- **Noche larga**: una habitación atrás de otra, a ver cuántos quesos traés.
- **Clásico**: el de las miguitas y los cuatro gatos, con los mismos laberintos, velocidades, puntos y tu récord.
- Palanca que nace donde apoyás el dedo (estirándola, corre), más botones de Correr y Tapita. Cuatro canciones de jazz de puntillas.

**Reglas de Firebase**: sin cambios. Pruebas: `estatico/raton-fuga.test.js` y `e2e/raton-fuga.test.js`.

## 🐸 V46 — Salta Rana: la Orquesta del Charco

`pages/games/juego-local-43.html` (`game-057`), rehecho dentro del plan de identidad: un recital de pueblo al aire libre, en vertical, con Ramona, la rana del banjo.

- **20 cruces en 4 lugares**: la ruta del pueblo (autos, colectivos, tractores, motos y semáforos), el arroyo (troncos, tortugas, yacarés y camalotes que se hunden), la estación (trenes con campana y cintas de valijas) y la laguna de noche.
- **En cada cruce falta un músico**: lo encontrás, viaja arriba de Ramona, se suma a la canción y lo llevás al escenario. Son **20 ranas y sapos que existen de verdad**, cada uno con su instrumento y un dato, y quedan en "La orquesta".
- **Farolitos** (tres por cruce, para la tercera estrella; en la laguna además alumbran) y **moscas**: cada una es un **salto largo** que pasa por arriba de una fila.
- Cada quinto cruce **algo te corre de atrás**: la barredora, la crecida, la topadora y la garza Filomena. En los demás, quedarse quieta mucho tiempo la trae, con aviso.
- Si perdés una vida volvés al último pasto, no al principio.
- **Sin parar**: una vida y a ver hasta dónde llegás.
- **Clásico**: el de los 5 nidos, con las mismas velocidades, puntos y tu récord.
- Tocar la pantalla salta para adelante, deslizar salta para ese lado, y hay botones (apretados, siguen saltando).
- Cuatro canciones con banjo. `kit/musica.js` suma los instrumentos `banjo` y `violin`.

**Reglas de Firebase**: sin cambios. Pruebas: `estatico/salta-rana.test.js` y `e2e/salta-rana.test.js`.

## 📦 V45 — Bodeguero: turno noche

`pages/games/juego-local-42.html` (`game-056`), rehecho dentro del plan de identidad: un depósito de noche, en vertical, con Nicanor el mapache y doña Lechuza, la jefa, por la radio.

- **20 turnos nuevos en 4 lugares**: el depósito, el frigorífico (las cajas patinan en el hielo), el correo (cada caja va a la marca de su etiqueta, con color y dibujo) y el muelle (una caja en el agua hace de puente). Todos propios y con el mínimo de empujes verificado por un resolvedor.
- **Se arrastra la caja** hasta donde la querés y Nicanor la empuja solo. También se puede deslizar el dedo para caminar, tocar una casilla o usar las flechas.
- **Deshacer** vuelve de a un empuje, sin límite. La **pista** dice qué caja empujar; si ya no hay solución, avisa cuántos empujes hay que volver, y eso no resta estrellas.
- **Estrellas**: tres si te acercás al mínimo sin pistas. **20 envíos** para abrir: cada turno muestra qué había en las cajas.
- La partida a medias queda guardada.
- **Clásico**: los 29 niveles de antes, con tus estrellas y tu récord.
- Cuatro canciones: bossa nocturna, campanas frías, baión con acordeón y bolero de muelle.

**Arreglo**: Cinco Letras, Trivia y Blackjack no tenían cómo volver al menú en mitad de una partida desde el celu. Ahora tienen un botón ☰ (opción `menu` del BG Kit). En Trivia el reloj sigue corriendo con ese menú abierto.

**Reglas de Firebase**: sin cambios. Pruebas: `estatico/bodeguero.test.js` y `e2e/bodeguero.test.js`.

## ⚓ V44 — Blackjack: la travesía del Doña Marea

`pages/games/juego-local-30.html` (`game-044`), rehecho dentro del plan de identidad: el salón de juegos de un transatlántico de los años 30, en vertical.

- **20 puertos en 4 tramos**, de Buenos Aires a Yokohama. Se gana llegando a una meta de fichas (o de manos ganadas) antes de que se acaben las manos. De 1 a 3 estrellas: llegar, cumplir el encargo y no usar favores.
- **Cuatro crupieres que se delatan**: cuando espían su carta ponen cara de contentos (17 o más) o de preocupados (12 a 16). Nacho, el cangrejo, nunca disimula; Marisa, la foca, casi nunca; Ramón, el pelícano, a veces actúa; el capitán Bigotes pone la cara al revés.
- **8 reglas de mesa**: cinco cartas ganan, noche de corazones, mar movido, dos manos, cartas a la vista, hora pico, mazo sin dieces y niebla.
- **3 favores** por puerto: Catalejo (ver la carta tapada), Timón (cambiar la última) y Salvavidas (devuelve la que te pasa). El Consejo es gratis y ahora explica el porqué.
- **20 postales** para juntar.
- **De a dos** en el mismo celu: ocho manos cada uno contra la banca. No manda puntaje.
- **Mesa libre**: la de siempre, con las mismas reglas, tus fichas y tu récord. Ahora manda un solo puntaje al levantarse de la mesa, no uno por mano.
- El mazo equipado en la tienda se sigue usando. Las fichas son del juego: no se compran ni se cambian por VicioCoins.
- Cuatro canciones de orquesta de a bordo: swing, rumba lenta, gitano y noche de gala.

**Reglas de Firebase**: sin cambios. Pruebas: `estatico/blackjack.test.js`, `e2e/blackjack.test.js` y la de "una mano se paga una vez" pasada a las reglas nuevas.

## 🎤 V43 — Trivia: El Gran Pico

`pages/games/juego-local-20.html` (`game-034`), rehecho dentro del plan de identidad: un programa de concursos de los 80 conducido por el tucán Tito.

- **20 programas en 4 ciclos** contra dos rivales con su propio atril. Son 6 personajes y cada uno sabe más de un tema. De 1 a 3 estrellas (ganar, con pocos errores y sin comodines).
- **9 clases de ronda**: pregunta y respuesta, verdad o mentira, banderas, tablero con temas y puntajes, poner en orden, ¿quién soy? con pistas, el número escondido, el colado y una final con apuesta.
- **Unas 550 preguntas** (antes 134), con un tema nuevo, Animales, y 32 banderas dibujadas. Las que ya salieron no se repiten hasta dar la vuelta.
- **Cuatro comodines**: Mitad, Público (nuevo), +10 segundos y Cambiar.
- **20 premios** para la vitrina, uno por programa.
- **Mano a mano**: dos jugadores en el mismo celu, uno de cada lado, a 7 puntos. No manda puntaje.
- **Clásico**: 10 preguntas por tema, con el mismo puntaje de antes. El récord sigue valiendo.
- Salir de la app con una pregunta en pantalla ya no frena el reloj.
- Cuatro cortinas propias.
- **Ranking**: se suma "El Gran Pico".

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/trivia.test.js` y `e2e/trivia.test.js`. Caché en `?v=39` y `altovicio-v39`.

## 🐙 V42 — Cinco Letras: la imprenta de Minerva

`pages/games/juego-local-9.html` (`game-019`), rehecho dentro del plan de identidad y en vertical.

- **20 encargos en 4 turnos**: a cada afiche le faltan palabras de cinco letras y la frase da una idea. Carteles del barrio (una palabra), Frases largas (tres en cadena: cada una arranca con la anterior impresa), A dos moldes (dos palabras a la vez) y Turno de noche (en cada línea una letra sale manchada). De 1 a 3 estrellas (terminar, con pocas hojas y sin pistas).
- **El afiche sale de la prensa** al terminar, con letras de madera, y queda en "Tus afiches". Cada hueco tiene varias palabras posibles: si repetís un encargo, cambia.
- **Acepta 10.850 palabras** (antes unas 1.100 y rechazaba muchas correctas). La lista sale de `an-array-of-spanish-words` (licencia MIT, con su aviso en el archivo).
- **Palabra del día**: la misma para todos, ahora con calendario. Sin pistas, en 6 intentos, como antes.
- **Libre**: sin límite. Lo que dejás por la mitad se guarda; ya no se puede salir para salvar la racha.
- **Se entiende sin distinguir los colores**: la letra en su lugar lleva una esquina blanca y la que va en otro lugar, un punto.
- **Pista** (solo en los encargos): hasta dos letras por palabra.
- Se quitó la opción de aceptar cualquier palabra: con el diccionario nuevo no hace falta.
- Cuatro canciones propias con contrabajo.
- **Ranking**: se suma "La imprenta". La mejor racha y las estadísticas de antes siguen valiendo.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/cinco-letras.test.js` y `e2e/cinco-letras.test.js`.

## 📰 V41 — Crucigrama: El Picotazo, el diario de Pluma

`pages/games/juego-local-29.html` (`game-043`), rehecho dentro del plan de identidad y en vertical.

- **20 páginas en 4 secciones**: Cocina, El mundo, Ciencia y Cultura, cada una con su papel y sus palabras. De 1 a 3 estrellas (terminar, a tiempo y sin pedir letras).
- **Un titular escondido**: las casillas con círculo arman una palabra. Al terminar sale la tapa del diario con el titular completo y queda en "Tus tapas".
- **540 palabras con pistas propias** (antes 198). Las que ya salieron quedan para el final, así tardan en repetirse.
- **Edición del día**: una por día, igual para todos, con calendario y racha.
- **Más cómodo en el celu**: teclado propio de tamaño fijo, la pista siempre a la vista con flechas para pasar de palabra, y lista completa de pistas. Cada palabra bien puesta queda impresa y ya no se borra.
- **Ayuda**: revisar (+10 s), una letra (+20 s) o la palabra entera (+60 s), los mismos tiempos de antes. Si la grilla está llena y algo no cierra, avisa.
- **Lo que dejás por la mitad se guarda** y se sigue desde el menú. En pausa se tapa.
- **Clásico**: 14 palabras de todos los temas contra reloj, como antes.
- Cuatro tangos suaves propios, uno por sección.
- **Ranking**: se suman "El Picotazo" y "Ediciones del día". El récord de tiempo de antes sigue valiendo en Clásico.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/crucigrama.test.js` y `e2e/crucigrama.test.js`. La prueba de dificultad de Duelo de Paletas usa azar fijo y más partidas: fallaba sola cada tanto.

## ✏️ V40 — Sudoku: el cuaderno de Punta

`pages/games/juego-local-35.html` (`game-049`), rehecho dentro del plan de identidad y en vertical.

- **Nunca hace falta adivinar**: cada hoja se resuelve sola con lógica antes de dársela al jugador. Vale también para el Clásico, incluido Experto.
- **20 páginas en 4 cuadernos**: Primeras hojas (4×4, 6×6 y 9×9), Retazos (cajas de forma libre y a color), Hojas con truco (círculos pares, diagonales y ventanas) y La libreta negra. De 1 a 3 estrellas (terminar, a tiempo y sin borrones ni pistas), con la nota en rojo.
- **Hoja del día**: una por día, igual para todos, con calendario y racha. Cambia de truco según el día de la semana.
- **Pista que explica**: el primer toque marca la zona y dice por qué; el segundo escribe, tacha o borra.
- **Más cómodo**: "Anotar" escribe todos los posibles con lápiz, dejar apretado un número lo deja fijo, y cada número muestra cuántos faltan. Lo que está bien escrito no se borra por accidente.
- En el cuaderno, equivocarse es un borrón y se sigue. En el Clásico, tres borrones terminan la partida, como antes.
- **Clásico**: las mismas cuatro dificultades y la misma cantidad de pistas. La partida que estaba guardada de antes se puede continuar.
- Cuatro canciones lo-fi propias, una por cuaderno. En pausa se tapa la hoja.
- **Ranking**: se suman "El cuaderno" y "Hojas del día". Los récords de Fácil, Medio, Difícil y Experto siguen valiendo.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/sudoku.test.js` y `e2e/sudoku.test.js`.

## 🎨 V39 — Nonograma: el taller de mosaicos de Azulina

`pages/games/juego-local-27.html` (`game-041`), rehecho dentro del plan de identidad y en vertical.

- **Nunca hace falta adivinar**: cada lámina se resuelve sola con lógica antes de dársela al jugador. Antes los tableros de 5×5 y 15×15 salían al azar y algunos no se podían deducir.
- **A color**: hasta 3 colores por lámina. Entre dos grupos del mismo color hay un hueco; si cambia el color, pueden ir pegados.
- **20 láminas en 4 lugares**: El patio, La costa, El jardín y El palacio (los años borraron algunos números, que muestran `?`). La última de cada lugar es un mural de 16×16 que se hace en 4 partes. De 1 a 3 estrellas (terminar, a tiempo y sin pistas).
- **Tu pared**: cada mosaico terminado queda colgado, con su frase.
- **Pista que explica**: marca los azulejos que ya se pueden saber y dice por qué; si hay un error, lo señala. Suma 10 segundos.
- **Más cómodo en el celu**: arrastrar cuenta los azulejos, los números listos se apagan, cada color dice cuántos faltan y en los tableros chicos aparece una lupa (dejando apretado se elige la casilla justa).
- **Lo que dejás por la mitad se guarda** y se sigue desde el menú.
- **Clásico**: 5×5, 10×10 y 15×15 contra reloj, ahora con dibujos de azulejo. En pausa se tapa.
- Cuatro canciones propias con guitarra, una por lugar.
- **Ranking**: se suma "El taller". Los récords de 5x5, 10x10 y 15x15 siguen valiendo.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/nonograma.test.js` y `e2e/nonograma.test.js`.

## 🏺 V38 — Buscaminas: la expedición del topo Anselmo

`pages/games/juego-local-8.html` (`game-018`), rehecho dentro del plan de identidad y en vertical.

- **Nunca hace falta adivinar**: cada tablero se arma y se resuelve solo con lógica antes de dárselo al jugador. Si se traba, se corre una trampa y se prueba de nuevo. Vale también para el Clásico.
- **20 excavaciones en 4 lugares**: El desierto, La selva, La ciudad hundida (el mar borró números, que muestran `?`) y La tumba del emperador (cámaras cerradas que se abren con llaves escondidas). La última de cada lugar es contra reloj. De 1 a 3 estrellas (terminar, a tiempo y sin pisar trampas).
- **20 reliquias y un museo**: cada excavación tiene una enterrada, que aparece de a pedazos.
- **Herramientas**: pala, bandera, pincel (prueba una losa sin riesgo), farol (muestra lo que hay alrededor) y guía (marca el próximo paso y explica por qué; suma 10 segundos).
- En la expedición hay 3 corazones: pisar una trampa ya no corta la partida.
- **Clásico**: los mismos tres tableros (9×9, 16×16 y 30×16), con un solo corazón. En el celu los grandes se arrastran y se acercan con dos dedos, así las losas se tocan bien. En pausa se tapan con una lona.
- Cuatro canciones propias, una por lugar.
- **Ranking**: se suma "Expedición". Los récords de Principiante, Intermedio y Experto siguen valiendo.

## 🐍 V37 — Snake: la víbora del monte misionero

`pages/games/juego-local-1.html` (`game-011`), rehecho dentro del plan de identidad y en vertical.

- **20 tareas en 4 lugares**: El monte, El arroyo, Las ruinas y Las cataratas. Hay que comer lo que pide la tablita, seguir el canasto en orden, crecer o cazar ranas. De 1 a 3 estrellas (cumplir, hacerlo a tiempo y no chocar).
- **4 jefes que se vencen rodeándolos** con el cuerpo, tres veces: el Coatí (roba fruta), el Carpincho (nada), el Tatú (cava) y el Yaguareté (acecha y salta).
- **Chocar ya no corta la partida**: se pierde un corazón y la víbora espera a que elijas para dónde seguir. Además hay un instante de gracia para doblar justo antes del choque.
- **Frutas del lugar con efecto**: ají (rápido y puntos dobles), mburucuyá (pasar sobre el propio cuerpo), mate (todo más lento), hongo (achica) y ananá (puntos).
- Agua para nadar, yacarés que cortan la cola, rejas que abren y cierran, puertas de a pares y piso que se cae.
- **Clásico**: sin fin y con una sola vida.
- Cuatro botones grandes o deslizar el dedo. Cuatro canciones propias; la primera es un chamamé con acordeón.
- **Las compras siguen valiendo**: las 4 pieles y los 3 terrenos tienen los mismos ids y precios, redibujados. Los terrenos se ven en el Clásico. Se suman dos pieles que no se venden: Yarará (20 estrellas) y Coral (45).
- **Ranking**: "El monte" y "Clásico". Los récords de los modos anteriores no se muestran más, porque los puntos se cuentan distinto.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/snake.test.js` y `e2e/snake.test.js`.

## ⛏️ V36 — Rocas Espaciales: la cooperativa minera

`pages/games/juego-local-14.html` (`game-028`), rehecho dentro del plan de identidad. Era el asteroids de siempre, acostado; ahora sos una nave minera, en vertical.

- **20 turnos en 4 zonas** (Cinturón de barro, Los anillos, Cueva de geodas y El Fogón): cada uno pide minerales. Se rompen rocas, se junta y se lleva a la base antes de quedarse sin aire. De 1 a 3 estrellas.
- **5 rocas distintas**: barro, hielo (se parte en tres), dorada (dura), geoda y lava (explota y rompe lo de al lado).
- **4 jefes** con placas que giran: Don Cascote, La Heladera, Doña Geoda y El Fogón. Hay que romper una placa y pegarles por el hueco.
- **Taller**: 6 mejoras (láser, motor, bodega, casco, imán y dinamita) que se pagan con vales, uno por turno y uno por estrella. No son VicioCoins. Se pueden devolver y elegir de nuevo.
- **El chatarrero** viene a robarse el mineral suelto; bajándolo se recupera. Cada 8 entregas la base repara un golpe.
- **Turno extra**: el modo sin fin, donde cada entrega da aire. Todos juegan con la misma nave, para que el ranking sea parejo.
- Palanca flotante a la izquierda, láser y dinamita a la derecha. Mientras se dispara la nave casi no avanza, así se puede apuntar.
- Cuatro canciones propias, con theremin y yunques.
- **Ranking**: "Turnos" y "Turno extra". El récord del juego anterior no se muestra más, porque los puntos se cuentan distinto.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/rocas-espaciales.test.js` y `e2e/rocas-espaciales.test.js`.

## 🖍️ V35 — Curvas Locas: tizas en el patio

`pages/games/juego-local-26.html` (`game-040`), rehecho dentro del plan de identidad. Era una arena de neón acostada; ahora es el patio de la escuela, parado para el celu.

- **8 grados**, de 1.º a Egresados, cada uno con su patio (macetas, mástil, bancos, arenero que frena, charcos donde la tiza no marca, canteros, mesas de la fiesta) y sus compañeros. De 1 a 3 estrellas según la diferencia.
- **8 compañeros** con cara, frases y manera de jugar propia: Juanchi, Caro, Rulo, Mili, Tobi, Nacho, Luz y Beto.
- **Saltar**: un botón nuevo para pasar por arriba de una raya. Tarda 6 segundos en volver.
- **6 cosas para agarrar**: goma de borrar, borrador, mareo, portón abierto, tiza gorda y timbre.
- **Recreo largo**: el modo sin fin. La tiza se borra a los 9 segundos, entran compañeros y se juntan figuritas.
- **2 en el mismo celu**, uno de cada lado con sus botones: mano a mano o con dos compañeros.
- Tres canciones propias, con kalimba, palmas y acordeón.
- **Lo comprado se mantiene**: las 4 estelas ahora son tizas del mismo color y las 2 arenas son el patio de día y el de noche. Mismos ids y precios.
- **Ranking**: "Grados" y "Recreo largo". El récord del juego anterior no se muestra más, porque los puntos se cuentan distinto.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/curvas-locas.test.js` y `e2e/curvas-locas.test.js`.

## 🥤 V34 — Explota Burbujas: la gaseosería

`pages/games/juego-local-28.html` (`game-042`), rehecho dentro del plan de identidad.

- **24 recetas** en 4 lugares (Kiosco, Playa, Cine y Fábrica), con 1 a 3 estrellas según los tiros que sobran. Cada una pide algo: juntar sabores, soltar las tapitas o vaciar todo.
- **Los vasos**: lo que cae sin apoyo llena los 4 vasos de abajo. Vaso lleno, un tiro más.
- **Sacudir la botella**: explotando se junta gas; con la barra llena se toca la botella y el próximo tiro es un chorro que atraviesa todo.
- **Burbujas nuevas**: congeladas, de menta (explotan), caramelo duro (hay que hacerlo caer), las que cambian de sabor y la Tutti Frutti, premio por 3 aciertos seguidos.
- La mira muestra el camino entero, con rebotes, y la casilla exacta donde va a quedar. En el celu, bajar el dedo cancela el tiro.
- Cada sabor tiene su color **y** su fruta, así se distinguen aunque cueste ver los colores.
- **Barra libre**: el modo sin fin, donde el techo baja cada vez más seguido.
- Cuatro canciones propias.
- **Ranking**: "Recetas" y "Barra libre". El récord del juego anterior no se muestra más, porque los puntos se cuentan distinto.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/explota-burbujas.test.js` y `e2e/explota-burbujas.test.js`.

## 🏒 V33 — Duelo de Paletas: la mesa de tejo del club

`pages/games/juego-local-12.html` (`game-026`), rehecho dentro del plan de identidad. Era un pong de neón acostado; ahora es una mesa de tejo parada, pensada para el celu.

- **Campeonato contra 8 vecinos**: Don Tito, la Nona Elsa, el Colo, las Mellizas (dos paletas), el Mago Raúl, la Profe Marta, el Tanque y la Zurda. Cada uno juega distinto, habla, pone caras y tiene su mesa
  (topes, topes que giran, aceleradores, arcos más grandes). De 1 a 3 estrellas por rival.
- **Tiros especiales**: peloteando se llena la garra y el próximo golpe hacia adelante sale con tu tiro. Al ganarle a un vecino aprendés el suyo: 7 en total (cañonazo, carambola, dos por uno, truco de magia, chanfle, piña al piso y zurdazo).
- **Rey de la mesa**: el que gana, sigue. Y **2 jugadores en el mismo celu**, enfrentados, cada uno con su marcador derecho.
- Fichas sobre la mesa: paletón, arquito, otro disco, garra llena y mesa rápida. El efecto sale de mover la paleta de costado al pegar.
- Cuatro canciones propias y sonidos de disco, banda, palo e hinchada.
- **Ranking**: "Campeonato" y "Rey de la mesa". El récord del pong no se muestra más, porque se jugaba distinto.
- En los rankings por niveles, quien todavía no ganó ninguno figura como "Recién empieza".

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/duelo-paletas.test.js` y `e2e/duelo-paletas.test.js`.

## 🏗️ V32 — Rompeladrillos: demoliciones, y una banda para los juegos

Empieza el plan de identidad (`PLAN-IDENTIDAD.md`): un juego por vez, cada uno con su mundo, su mecánica, su marcador y su música.

**Rompeladrillos** (`pages/games/juego-local-24.html`, `game-038`), rehecho como una obra en demolición:
- **Lo que queda sin apoyo se derrumba.** Cortando el lugar justo se cae medio edificio, y paga más cuanto más cae.
- **24 obras** en 4 zonas (Barrio, Puerto, Fábrica y Centro), con 1 a 3 estrellas y una **máquina jefe** en cada una. Más el **turno sin fin**.
- La paleta es un **volquete**: junta escombros y, con la caja llena, suelta la **bola de demolición**, que atraviesa todo.
- Materiales con reglas propias: ladrillo, hormigón, acero, vidrio, dinamita, garrafas y cajas de herramientas. 8 herramientas.
- En el celu se arrastra el dedo en cualquier parte, sin tapar el volquete. No hay que cazar el último ladrillo: si queda poco, la estructura cede.
- **Ranking**: "Obras" (niveles y estrellas) y "Turno sin fin". El récord del juego anterior no se muestra más, porque se jugaba distinto.

**Música** (`kit/musica.js`): motor nuevo con instrumentos sintetizados (bajo, piano eléctrico, marimba, vientos, acordeón, batería y más), que crece con la partida. Cada zona de Rompeladrillos tiene su canción.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/rompeladrillos.test.js`, `estatico/musica.test.js` y `e2e/rompeladrillos.test.js`.

## 🎮 V31 — Tower Defense rehecho: ahora es Última Vida

El juego se hizo de nuevo sobre el mismo archivo (`pages/games/juego-local-16.html`, id `game-030`), con nombre, historia y dibujos propios: los bugs quieren apagar la consola.

- **Oleadas**: se puede **adelantar** la siguiente (hasta 3 juntas, con premio en oro), dejar el **pase automático** y jugar a ×1, ×2 o ×3. Antes de cada una se ve qué viene.
- **8 mapas** (antes 3), cada uno con su mundo: Salón Arcade, Pradera 8 Bits, PC Gamer, Estación Espacial, Mazmorra, Ciudad Neón, Lag Polar y Servidor Final.
  Tres tienen dos entradas. Algunas casillas dan más alcance, daño o velocidad.
- **Campaña** con 1 a 3 estrellas por mapa, que abre mapas y torres, y **modo infinito**.
- **7 torres**: Joystick, Cooler, Mouse Láser, Lanzacartuchos, Router, Antivirus y Streamer. Tres niveles y después se elige una de dos ramas (14 finales distintos).
- **Player 1**: un héroe que se mueve por el mapa, sube de nivel y hace combos. Más dos poderes: Meteorito y Hielo.
- **13 enemigos**, con voladores, invisibles y blindados, y 5 jefes con habilidades (GAME OVER, RAGE QUIT, PANTALLA AZUL, EL LAG y MEGABUG).
- **Se guarda solo entre oleadas**: si se cierra la app, aparece "Continuar".
- Gráficos, efectos y música nuevos. Funciona con el celu parado, acostado y en la compu.

**Ranking**: uno para Infinito y uno por mapa. Los récords de los 3 mapas viejos no se muestran más, porque el juego es otro. Las estrellas salen del récord, así vuelven solas en otro celu.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/ultima-vida.test.js` y `e2e/ultima-vida.test.js`. Caché en `?v=38` / `altovicio-v38`.

## 🔧 V30.1 — Salas que no se pueden borrar y arreglos de Fútbol de Chapas

- **Salas online (todos los juegos)**: el anfitrión podía borrar la sala desde la consola del navegador y quedarse con la victoria. Ahora solo se borra una sala en espera y con
  lugar libre, y el estado de la sala no puede volver atrás. Además, si una sala desaparece en plena partida, se cierra sin ganador, sin premio y sin tocar el Elo.
- **Fútbol de Chapas · pelota en la línea**: podía frenar adentro del arco sin ser gol, y el arquero no la podía sacar. Ahora, si frena pisando la línea entre los palos, es gol.
- **Fútbol de Chapas · rival quieto**: dos plazos seguidos sin tocar nada cuentan como abandono. Si no juega ninguno de los dos, es empate. Confirmar una jugada vacía a mano no cuenta.
- **Tutti Frutti**: ya no valen AXQZ ni ABCDE. Entran al listado Zoe, Benteveo, Quilmes y Haedo.

**⚠️ Reglas de Firebase**: cambió `database.rules.json` (`rooms/$room` y `rooms/$room/status`). Hay que publicarla a mano en la consola, después de que el sitio muestre esta versión.
`firestore.rules` no cambió. Caché en `?v=37` / `altovicio-v37`.

## ⚽ V30 — Juego nuevo: Fútbol de Chapas

- **Fútbol de mesa por turnos simultáneos** (`pages/games/futbol-chapas.html`, categoría Deportes): 5 chapas por lado, hasta 3 tiros por jugada. Los dos arman
  su jugada en secreto y se mueve todo junto. Gana el primero en hacer 3 goles; a las 20 jugadas, el que va ganando.
- **4 formaciones** (3-1, 1-2-1, 1-1-2 y 1-3), que se eligen al empezar y después de cada gol.
- **Modos**: contra la IA, IA Difícil, 2 en el Mismo Celu (se pasa una sola vez por jugada), Ranked y Online Casual. Abre sin conexión y se puede desafiar desde Social.
- **Se apunta estirando la chapa hacia atrás**: la flecha marca la dirección y un círculo muestra hasta dónde llega. 30 segundos por jugada online.
- **Online sin espiar**: primero viaja solo un sello de la jugada y recién con los dos sellos se muestra. La física usa números enteros, así los dos celulares ven lo mismo.
- **6 canchas** en la tienda: Césped, Potrero, Futsal, Playa, Nevada y Noche iluminada.

**Visor (todos los juegos)**: en el celu, el juego se pasaba 12 px por debajo de la pantalla (4 px acostado) y los botones de abajo quedaban pegados al borde. Ahora entra justo.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `estatico/futbol-chapas.test.js` y `e2e/futbol-chapas.test.js`. Caché en `?v=36` / `altovicio-v36`.

## 🧭 V29 — Barra de abajo, amigos en el inicio y enlace de amigo

**Navegación (celu)**
- **Barra de abajo** con Inicio, Tienda, Social, Ranking y Perfil, en el inicio y en Social, con el número de avisos. Se esconde al escribir. En la compu no cambia nada.
- El botón **Atrás** del celu vuelve de una sección a Inicio en vez de cerrar la app. Recargar mantiene la sección abierta. El menú ☰ sigue, con Favoritos y Logros.

**Amigos**
- Fila en el inicio con **En línea** y **Favoritos**. Al tocar a alguien: unirse a su partida, desafiar, chatear o marcarlo como favorito.
- **Invitar con mi enlace** (menú de compartir del celu, o copiado). Quien lo abre ve quién invita y elige si manda la solicitud: el enlace nunca crea la amistad solo.
  Respeta los bloqueos en los dos sentidos. Si la persona no tenía cuenta abierta, se retoma al entrar con Google (hasta 24 h).
- Cada amigo muestra hace cuánto lo es ("Amigos hace 3 meses").
- Social en el celu: primero lo que hay que responder y los amigos; el perfil y las listas vacías van abajo.

**Billar 8**
- **▲ y ▼** del ajuste fino ahora son botones: un toque mueve apenas la puntería y mantenerlos apretados la sigue girando.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `navegacion.test.js`. Caché en `?v=35` / `altovicio-v35`.

## 🛒 V28 — Tienda: dados y mazos compartidos, ofertas, colecciones y buscador

**Se compra una vez, sirve en todos**
- Los dados valen en Ludo y Generala, y los mazos en Ocho Loco y **Blackjack** (que ahora muestra el dorso equipado).
- Quien había pagado el mismo dado en los dos juegos recupera la segunda compra (300 🪙) al entrar, con un aviso. Pasa una sola vez.
- Desde la tienda se equipan en todos sus juegos a la vez; desde la ficha de un juego, solo en ese.

**Tienda del inicio** (ahora en `js/tienda.js` y `css/tienda.css`)
- **Ofertas de la semana**: 6 ítems con 20, 30 o 40% menos, iguales para todos, que cambian cada lunes. Tres están siempre al alcance de los niveles 1 y 2.
  El precio rebajado vale también en la ficha del juego. Si la oferta termina con la página abierta, no se cobra y avisa.
- **Colecciones**: 9 temas (Neón, Oro y realeza, Fuego, Espacio…) con cuántos ítems tenés de cada uno.
- **Dados y mazos** y **Tableros** de los 24 juegos, que antes solo se compraban dentro de cada juego.
- **Buscador** por nombre, rareza, tipo o juego, sin importar tildes.
- Si no te alcanza, el botón dice cuánto te falta. En el celu el avatar es compacto y las ofertas se ven sin bajar.
- La muestra de los dados se ve con su color (el dado blanco parecía negro).

**Online**
- Cerrar la app en plena partida a veces dejaba al jugador "conectado" para siempre y el rival no ganaba nunca. Ahora el aviso de desconexión queda activo
  hasta que "abandonó" está escrito en la sala.
- Si quien ganó sale enseguida, el celular del rival termina de procesar la partida antes de darla por abandonada. Antes los dos podían quedar como ganadores y no cobraba ninguno.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `tienda.test.js` y un caso en `estatico`. Caché en `?v=34` / `altovicio-v34`.

## 🎮 V27 — Ficha de cada juego, nivel por juego y premios apilados

**Ficha del juego (los 24 con AltoVicio SDK)**
- Al abrir un juego aparece primero su ficha, con **Jugar**, **Comprar**, **Ranking** y **Cómo jugar**. En el celu el ranking no se podía ver: ahora sí.
- Jugar: **Partida rápida** (Online Casual), **Ranked** (con tu Elo y un botón "i" que lo explica), solo o en el mismo celu, sala con código y desafiar a un amigo.
  En Ludo, Generala, Ocho Loco y Tutti Frutti se elige si son 2, 3 o 4.
- Salir del juego, el botón Atrás o cancelar la búsqueda vuelven a la ficha. Cancelar libera la cola. Desafíos y salas con código entran directo, como antes.
- **Nivel y rango por juego** (Principiante, Aficionado, Hábil, Experto, Maestro): 20 XP por ganar, 12 por empatar y 8 por perder, en cualquier modo. Cuenta lo ya jugado
  y no tiene relación con el Elo ni con el nivel de la cuenta.

**Portal**
- Misión diaria nueva, **Juego del día** (30 🪙 y 30 XP). Las misiones sin terminar tienen el botón "Adelante".
- Los premios salen de a uno (victoria, XP, VicioCoins, Elo, nivel del juego, misión completada). Al terminar contra alguien aparecen respuestas rápidas.
- Aro "Preparando partida…" mientras carga el juego y aviso "Conectándose al servidor…" si se corta la conexión en una partida.
- La cabecera ya no muestra "Nv.1", "0/1000 XP" y "0" mientras lee la cuenta. Mirar la ficha no suma tiempo jugado.

**Social**
- Amigos favoritos (♥), que quedan arriba de la lista. La burbuja de chat comprada ahora la ven también los demás.

**Reglas de Firebase**: sin cambios. Pruebas nuevas: `hub.test.js` y un caso en `social`. Las que abren el juego usan `&directo=1`. Caché en `?v=33` / `altovicio-v33`.

## ⏱️ V26.4 — Victorias confirmadas, reloj en Damas, Batalla Naval y Ajedrez

**Online**
- Una victoria o un empate online se paga recién cuando el rival mandó su resultado, salió o lleva más de 45 s sin conexión. Mientras tanto queda pendiente
  (aunque se cierre la app) y no hay plazo que la pague sola. Quien dice "gané" al arrancar no cobra, y ya no le quita el premio a quien gana de verdad.
- Un resultado online sin sala en juego no se paga. Rendirse en Damas y Reacción en Cadena manda el resultado antes de soltar la sala.
- **Reloj de turno** en Damas (30 s por turno) y Batalla Naval (60 s para ubicar la flota, 30 s por disparo). **Ajedrez**: 10 minutos por jugador, sin jugada automática,
  también en la sala con código.
- **Ocho Loco**: por la red viaja la lista de acciones; ya no se mandan las manos ni el mazo.
- Social: si bloqueabas o borrabas a alguien mientras se cargaban los perfiles, podía volver a aparecer como amigo en pantalla hasta recargar.
- Emparejar: primero se reserva el asiento y después se toca la cola.

**Juegos y app**
- **Tutti Frutti**: contra el bot, lo que no está en el listado vale 0. El filtro rechaza teclas seguidas (ASDFG) y cuatro consonantes que no existen en español.
- Sin conexión, Social y las demás páginas sin guardar muestran "Sin conexión" en vez del lobby roto. Las portadas que faltaban se guardan en segundo plano.
- Grupos: lo que escriben personas bloqueadas no aparece en la charla abierta, en la lista de grupos ni en los avisos.

**Reglas de Firebase (se publican a mano)**: solo `database.rules.json`, `avMatch`: borrar la entrada con `libres == 1` exige un asiento (1 a 3) reservado en esa sala.
**Publicarla después de que el sitio nuevo esté online**: la versión anterior tocaba la cola antes de sentarse y dejaría de emparejar.
- Pruebas nuevas: `arreglos-v264` y casos en `abandono-visor`, `abandono-juegos`, `social`, `salas-viejas` y `reglas/database`. Caché en `?v=32` / `altovicio-v32`.

## 🛡️ V26.3 — Social entre amigos, bloquear personas y arreglos de Blackjack, Ajedrez y Ahorcado

**Juegos**
- **Blackjack**: al pasarse, llegar a 21 o doblar, los botones y el teclado se bloquean en el acto. La mano pasa al crupier y se paga una sola vez.
- **Ajedrez**: tablas automáticas por triple repetición, material insuficiente y 50 jugadas, en todos los modos (online, los dos celulares llegan al mismo
  resultado). Si se acaba el tiempo y al rival solo le queda el rey, también son tablas. "Aleatorio" se sortea en cada partida y no se pierde del menú.
  La jugada pendiente de la IA se cancela al reiniciar o volver al menú.
- **Ahorcado**: la pista cuesta 8 segundos en Contrarreloj y hay 3 por partida en Racha (Clásico y duelos: 30 puntos, como antes). La letra regalada no suma puntos ni tiempo.

**Social**
- Chat, desafíos, invitaciones y alta en grupos, **solo entre amigos**. Las charlas viejas con gente que ya no es amiga se pueden leer, pero no escribir.
- **Bloquear personas** (chat, solicitudes y buscador) y lista de bloqueados en Amigos.
- Grupos: cada uno se saca solo a sí mismo y quien maneja el grupo puede sacar a otros (botón 👥). Si se va, queda a cargo quien lleva más tiempo.
  Cuando sale el último, se borran el grupo y sus mensajes.

**Reglas de Firebase (se publican a mano)**: solo `firestore.rules` (`blocks` nuevo; `chats`, `gameInvites`, `groups`, `friends` y `friendRequests`).
- Pruebas nuevas: `arreglos-v263`, `social` (Social completo con Firestore en el emulador) y más casos en `reglas/firestore`. Caché en `?v=31` / `altovicio-v31`.

## 🔧 V26.2 — Abandonos, reloj de turno y arreglos de fondo

**Online**
- **Abandono**: el que queda gana en los 24 juegos del SDK (antes Cuatro en Línea, Ludo y Generala seguían esperando para siempre; los arcade
  ignoraban al que se iba en la cuenta regresiva y en Ahorcado había que terminar todas las palabras). De a 3 o 4 se saltea su turno.
- Sin conexión más de 45 s = abandonó, para todos los juegos. Las reconexiones cortas se toleran.
- Salir de un Ranked en curso cuenta como derrota, una sola vez. Si se cerró la app, se aplica al volver.
- **Reloj de turno** en Ludo (30 s), Generala (40 s) y Ocho Loco (30 s); el de Cuatro en Línea (20 s) avanza aunque el rival tenga la app en segundo plano.
  Si se acaba, juega solo; dos seguidas = abandono. Ludo online usa siempre 2 fichas (cada uno podía elegir otra cantidad y los tableros no coincidían).
- La cola nunca espera sin límite (busca otra sala o pasa al bot), devuelve el lugar al cancelar y usa la hora del servidor.
- Si los dos dicen que ganaron, no se paga ni cambia el Elo. El visor ignora resultados de otro juego.

**Juegos**
- Bullet Hell: perder una vida entre muchas balas rompía el juego. Buscaminas: reiniciar cancela las explosiones pendientes. Cuatro en Línea: el doble toque tira una sola ficha.
- **Tutti Frutti**: lo que no parece una palabra vale 0 y las dudosas se pueden impugnar (online, hasta 2 por ronda; en Mismo Celu decide la mesa).
- Operación 87: el aviso "Girá el celu" entra en pantalla. Piedra Papel Tijera y Ajedrez sin botones cortados en 360 px.
- Botones de arriba de 48 px (SDK, AVKit, BG Kit y visor) y campos de texto de 16 px.

**Cuentas y app**
- Entrar como invitado conserva el progreso; cerrar sesión de invitado pide confirmación; la migración a Google ya no exige nombre; monedas y XP no numéricos se sanean.
- Abrir un juego ya no cuenta como partida jugada. El texto de premios sale de la configuración real. Equipar acepta ids con y sin prefijo y muestra el error.
- Sin conexión, un juego no guardado muestra "Sin conexión" en vez del portal adentro del marco. Se guardan las portadas de 051, 054 y 076 a 080.

**Reglas de Firebase (se publican a mano)**: `database.rules.json` (`avMatch`, `rooms/players/fin` y `offAt`, `presence`) y `firestore.rules` (`friendRequests`).
- Plan para pasar la economía al servidor en `PLAN-BACKEND.md` (propuesta).
- Pruebas nuevas: `abandono-juegos`, `abandono-visor`, `arreglos-juegos`, `cuentas` y reglas de Firestore. Caché en `?v=30` / `altovicio-v30`.

## 🎖️ V26.1 — Operación 87 estilo 1987, nombres propios y Geometry Dash afuera

- **Operación 87** (`operacion-87.html`): arte nuevo con el clima de los run & gun de 8 bits. Comandos con vincha, soldados con casco, cañones,
  tanquetas y arañas mecánicas; selva nocturna con palmeras y agua, puerto, fundición y cuartel. Jefes: búnker, tanque caminante, helicóptero
  y cráneo de acero. Todo dibujado por código y propio. No cambian controles, reglas, dificultad ni skins (mismos ids y precios).
- **Nombres propios** en vez de marcas ajenas (mismos `id`, récords y links; el nombre viejo queda solo como etiqueta de búsqueda):
  Tetris → Lluvia de Bloques, Wordle ES → Cinco Letras, Pong → Duelo de Paletas, Asteroids → Rocas Espaciales, Galaga → Enjambre Estelar,
  Arkanoid → Rompeladrillos, Pac-Man → Ratón a la Fuga, Curve Fever → Curvas Locas, Bubble Shooter → Explota Burbujas,
  8 Ball Pool → Billar 8, Bodeguero (Sokoban) → Bodeguero. Portadas rehechas.
- **Ratón a la Fuga** cambia también de aspecto: ratón, cuatro gatos, miguitas y quesos. **Lluvia de Bloques** usa colores propios.
- **Geometry Dash** retirado del catálogo (`retirado: true`).
- Caché en `?v=29` / `altovicio-v29`. No cambian las reglas de Firebase.

## 🧹 V26 — Limpieza del catálogo: 14 juegos retirados

- Salen de listados, buscador, destacados e invitaciones: Infinite Runner, Piano Tiles, Cartas: Guerra y Mayor o Menor, Fruit Catch,
  Torre Apilable, Whack-a-Mole, Simon Says, 15 Puzzle, Memory Match, Typing Speed, Color Flood, Maze Runner, Flappy Bird y Doodle Jump.
- No se borró nada: campo nuevo `retirado: true` en `js/games-data.js`. Los links, récords, favoritos y recientes siguen andando.
  Para que uno vuelva, se borra ese campo.
- La cantidad de juegos del lobby ahora cuenta solo los que se muestran.

## 📺 V26 — Juego nuevo: Operación 87 (run & gun propio)

- **Operación 87** (`pages/games/operacion-87.html`, game-081, Acción): 1987, una señal pirata despierta a los electrodomésticos.
  Nombre, historia, enemigos, niveles, dibujos, música y código propios; todo se dibuja y suena por código.
  - 8 direcciones, salto giratorio, cuerpo a tierra, bajar de plataformas, dos armas a la vez, 5 armas con 3 niveles y especial con carga.
  - Campaña de 4 misiones con jefe (guarda la misión para "Continuar"), 2 jugadores cooperativo, Online Casual y Ranked (2,5 min, mismo recorrido).
  - Palanca de 8 direcciones, 4 botones y tiro automático; parado, acostado, teclado y joystick (Gamepad API).
  - 5 uniformes: Brigada 87 (gratis), Neón ácido, Comando sombra, Armadura dorada y Monitor de fósforo (filtro de pantalla).
- Primer juego que carga el AVKit desde `kit/` en vez de llevarlo pegado: los dos archivos están en `PRECARGA`.
- Visor: `apaisado: true` en el catálogo lo pone a pantalla completa también con el celular acostado (solo ese juego).
- `AV_MATCH_END` de este juego suma `tiempo` (segundos) y `nivel`. No cambian las reglas de Firebase, la economía ni el kit.
- Pruebas: `tests/e2e/operacion-87.test.js` y controles nuevos en `catalogo.test.js`. Caché `v28`.

## 💡 V25 — Juego nuevo: Enchufados (90s Games, 5 de 5)

- **Enchufados** (`pages/games/enchufados.html`, game-080, puzzle), con AVKit. Idea tomada de `flow-state` de 90s Games
  (MIT, aviso conservado); reglas, código y arte nuevos.
  - Uní cada par de enchufes con su cable, sin cruzarlos, hasta cubrir todas las casillas. Cada tablero resuelto le devuelve
    la luz a una cuadra del barrio. Tableros de 5×5 a 8×8 infinitos, siempre con solución.
  - Cada color tiene su propio dibujo, así se distinguen también sin ver bien los colores. Hay pistas y "Borrar todo".
  - Modos: **Apagón** (cada tablero suma segundos, meta 10 cuadras), **Sin Reloj** (8 tableros), **2 en el Mismo Celu** (cara a cara,
    a la vez), **Carrera contra la IA**, **Duelo Ranked** y **Casual** (2 min, los mismos tableros para los dos).
  - 4 tableros: Barrio de noche (gratis), Taller, Plano azul y Plaqueta dorada.
- Catálogo, portada `cap-game-080.webp`, `PRECARGA` y `JUEGOS_DESAFIO`. No cambian las reglas de Firebase ni el kit.

## 🌊 V25 — Juego nuevo: Gran Ola (90s Games, 4 de 5)

- **Gran Ola** (`pages/games/gran-ola.html`, game-079, arcade), con AVKit. Idea tomada de `tidal-wave` de 90s Games
  (MIT, aviso conservado); reglas, física, código y arte nuevos.
  - Surf con un dedo: mantener apretado baja la ola con peso, soltar te hace volar desde la cresta. Un toque corto salta en el
    agua (para pasar las boyas) y hace un giro en el aire.
  - Caer en la bajada es "¡Perfecta!": más velocidad y combo, hasta x5. Tocar el agua en medio de un giro es una caída.
  - Modos: **Escapá del Tsunami** (meta 1.200 m), **Contrarreloj** (75 s), **2 en el Mismo Celu** (cara a cara, carrera de 1.000 m),
    **Carrera contra la IA**, **Duelo Ranked** y **Casual** (90 s, el mismo mar para los dos).
  - 4 mares: Tropical (gratis), Atardecer, Noche brillante y Mar de hielo.
- Catálogo, portada `cap-game-079.webp`, `PRECARGA` y `JUEGOS_DESAFIO`. No cambian las reglas de Firebase ni el kit.

## 🏃 V25 — Juego nuevo: Maratón de Cuentas (90s Games, 3 de 5)

- **Maratón de Cuentas** (`pages/games/maraton-de-cuentas.html`, game-078, puzzle), con AVKit. Idea tomada de `math-marathon` de
  90s Games (MIT, aviso conservado); reglas, código y arte nuevos.
  - Cada cuenta bien resuelta es un kilómetro y el corredor avanza. Se contesta tocando una de 4 opciones, sin teclado.
  - 9 niveles: sumas y restas, tablas, divisiones, el número que falta, cuentas de dos pasos, porcentajes y cuadrados.
  - Contestar rápido suma más y cada 5 seguidas sube el multiplicador, hasta x3.
  - Modos: **Maratón** (3 vidas, meta 42 km), **Contrarreloj** (60 s), **2 en el Mismo Celu** (cara a cara y a la vez),
    **Carrera contra la IA**, **Duelo Ranked** y **Casual** (90 s, las mismas cuentas para los dos).
  - 4 circuitos: Parque (gratis), Costanera, Ciudad de noche y Montaña nevada.
- Catálogo, portada `cap-game-078.webp`, `PRECARGA` y `JUEGOS_DESAFIO`. No cambian las reglas de Firebase ni el kit.

## 💎 V25 — Juego nuevo: Mina de Cristales (90s Games, 2 de 5)

- **Mina de Cristales** (`pages/games/mina-de-cristales.html`, game-077, puzzle), con AVKit. Idea tomada de `crystal-fusion` de
  90s Games (MIT, aviso conservado); reglas, código y arte nuevos.
  - Uní 3 o más cristales en un tablero de 8×8, deslizando o tocando dos vecinos. **4 en línea** = rayo, **L o T** = bomba,
    **5 en línea** = prisma. Las especiales se combinan entre sí y cada cadena multiplica los puntos.
  - Modos: **Niveles** (20 jugadas por nivel, con rocas desde el 3), **Contrarreloj** (90 s), **2 en el Mismo Celu** y **Contra la IA**
    (por turnos en el mismo tablero, con turno extra por jugada grande), **Duelo Ranked** y **Casual** (2 min, la misma mina para los dos).
  - Cada color tiene su propia talla, así se distinguen también sin ver bien los colores. Ayuda a los 6 s sin jugar, y si no quedan
    jugadas el tablero se mezcla solo.
  - 4 minas: Amatista (gratis), Glaciar, Volcán y Mina dorada: cambian paredes, marco y colores.
- Catálogo, portada `cap-game-077.webp`, `PRECARGA` y `JUEGOS_DESAFIO`. No cambian las reglas de Firebase ni el kit.

## 💥 V25 — Juego nuevo: Reacción en Cadena (90s Games, 1 de 5)

- **Reacción en Cadena** (`pages/games/reaccion-en-cadena.html`, game-076, estrategia), con AltoVicio SDK.
  Idea tomada de `chain-reaction` de 90s Games (MIT, aviso conservado en el archivo y en `docs/LICENCIAS-TERCEROS.md`); el código es nuevo.
  - Tablero de 6×8. Cada casilla explota al juntar tantos átomos como vecinas tiene, reparte uno a cada una y las pinta de su color.
    Las explosiones van por olas y se animan (átomos que vuelan, aros, chispas, sonido que sube con cada ola y cartel "¡Cadena x7!").
  - Modos: **Ranked** y **Online Casual** 1v1 (30 s por jugada), **Mismo Celu** de 2 a 4, **IA Fácil / Difícil** y **Todos contra todos**
    (vos contra 3 IA). La IA difícil mira tu mejor respuesta: le ganó 18 de 20 a la normal y 20 de 20 a la fácil.
  - Bot a los 6 s del Ranked (`avContraBot`), desafíos desde Social, `?preview=1` con 4 IA y 4 tableros (Neón gratis, Lava, Océano, Galaxia).
  - Online sin tocar el portal: la jugada viaja como `MOVE {move:{fr,fc,tr,tc}}` (mismo formato que el ajedrez).
- Catálogo, portada `cap-game-076.webp`, `PRECARGA`, `JUEGOS_DESAFIO` y `MESA` de `tests/e2e/bots.test.js`. Caché `?v=27` / `altovicio-v27`.

## 📞 V24 — Tanda 4: Teléfono Descompuesto (ex Gartic Phone) rediseñado

- **Teléfono Descompuesto** (`pages/gartic-phone/index.html`, game-024) rehecho con el mismo formato de sala (`gor2phone/{COD}`):
  las reglas de Firebase no cambian. Se renombró en el catálogo, la portada y los textos del portal (`index.html`, `js/main.js`),
  porque "Gartic Phone" es el nombre de otro juego. La carpeta y el id siguen iguales y lo encuentra quien busque "gartic phone".
  - **Gráficos**: logo propio (tubo de teléfono en SVG), fondo violeta con cables de neón y reloj circular.
    Arriba se ven los pasos de la cadena (✍️ 🎨 ✍️ 🎨) y "2/4 ✓".
    En la sala de espera aparecen las caras de los que ya terminaron.
  - **Revelación tipo chat**: el anfitrión muestra la cadena **paso a paso** y todos ven lo mismo a la vez.
    Cada paso entra con animación y todos pueden dar **❤️**. Al final hay **premios**: el más querido, el mejor dibujo y
    la frase más graciosa. Con 💾 se guarda la cadena como una imagen larga, para mandarla por WhatsApp.
  - **Modos**:
    - "Cada uno escribe" o **"El juego reparte"**: 50 frases propias, para grupos que no saben qué escribir. En este modo se arranca dibujando.
    - Ritmo **Rápido / Normal / Tranqui**, con tiempos distintos para escribir y para dibujar.
    - Cadena **completa o corta** (4 pasos).
    - Botón **🎲 Idea** al escribir la primera frase.
  - **Herramientas de dibujo** iguales a las de Dibujá y Adiviná: 18 colores, 4 grosores, balde, goma, deshacer y borrar.
- **Arreglos**:
  - El pincel arrancaba en **blanco sobre la hoja blanca**: el primer trazo no se veía.
  - La ronda la pasaba solo el anfitrión, y solo después de mandar lo suyo. Si cambiaba el anfitrión, o alguien
    se iba o se desconectaba, **la partida quedaba trabada para siempre**. Ahora el anfitrión pasa de ronda cuando terminaron todos los
    que siguen conectados, o 6 s después del tiempo. Al que falta se le pone un paso vacío ("🙈 No dibujó nada") y la cadena sigue.
  - Cualquiera podía mover la revelación. El reloj usaba la hora de cada celu (ahora la del servidor).
  - Las cadenas se reescribían enteras en cada ronda. Ahora cada uno guarda solo su paso, y los dibujos se mandan
    achicados (~10 KB): la sala ya no descarga todos los dibujos en cada cambio.
  - Recargar la página te sacaba de la sala. Ahora "Volver a la sala" te devuelve, y lo que estabas escribiendo no se pierde.
  - Con muchos rellenos el balde trababa el celu (se cambió por un relleno por líneas, mucho más rápido).
  - Si se corta el anfitrión, el mando pasa al primero conectado. También se puede sacar jugadores del lobby. Ahora entran hasta 10.
- Portada nueva (`cap-game-024.webp`).

## 🎨 V24 — Tanda 3: Dibujá y Adiviná rediseñado

- **Dibujá y Adiviná** (`pages/gartic/index.html`) rehecho, con el mismo formato de sala (`gartic/{COD}`): las reglas de Firebase no cambian.
  - **Gráficos**: hoja blanca de 800×600 con sombra (antes era un lienzo gris oscuro), fondo con manchas de pintura, logo propio
    (paleta y pincel en SVG), reloj circular que se pone rojo al final, tira de jugadores con ✏️ y ✓, cartel "¡Primero! +189",
    podio y confeti al final. Sonidos con Web Audio.
  - **Herramientas**: 18 colores, 4 grosores, lápiz, **balde de pintura** (rellena una zona), goma, **deshacer** por trazo y
    borrar todo. Los trazos se mandan como líneas continuas (antes, segmentos sueltos) y se usan los eventos de puntero:
    dibujar con el dedo es más suave.
  - **Jugabilidad**:
    - Vueltas completas (todos dibujan 1, 2 o 3 veces; antes con "5 rondas" algunos no dibujaban nunca).
    - Palabras fáciles, normales, difíciles (acciones y conceptos) o mezcla, más **palabras propias** del anfitrión.
      Cada opción muestra cuánto vale.
    - **Pistas de letras** a la mitad y a los 3/4 del tiempo.
    - Aviso **"🔥 ¡X está muy cerca!"** cuando alguien le erra por una letra.
    - Las respuestas valen sin tildes ni mayúsculas ("avion" = "Avión").
    - Puntos por velocidad y dificultad, bonus al primero y al segundo, y el que dibuja suma por cada uno que adivina.
    - Reacciones 👍 😂 🔥 sobre el dibujo y **galería** de todos los dibujos al final (se pueden bajar).
    - 15 s para elegir palabra (si no, se elige sola). El turno termina solo cuando todos adivinaron.
    - El anfitrión puede saltear un turno, sacar jugadores del lobby y "Jugar otra vez" con los mismos.
- **Arreglos**:
  - **Trampa**: la palabra y las 3 opciones estaban en la sala, visibles para todos. Ahora las opciones solo existen en el celu del
    que dibuja, y en la sala queda solo una huella (SHA-256 con sal) para comprobar las respuestas.
  - El turno solo terminaba antes de tiempo si el último en adivinar era el anfitrión.
  - Cada trazo volvía a dibujar toda la sala: ahora se escuchan por separado estado, jugadores, trazos y chat.
  - El reloj usaba la hora de cada celu (ahora la del servidor).
  - Si el que dibujaba se iba, la ronda quedaba trabada.
  - Recargar la página te sacaba: ahora "Volver a la sala" te devuelve a tu lugar (y el que dibuja recupera su palabra).
  - Si se corta el anfitrión, el mando pasa al primero conectado.
- Portada nueva (`cap-game-023.webp`).

## 🕵️ V24 — Tanda 2: Impostor rediseñado

- **Impostor Online** (`pages/impostor/index.html`) rehecho de punta a punta, con el mismo formato de sala (`impost/{COD}`,
  `__sec`, `__chat`): las reglas de Firebase no cambian.
  - **Gráficos**: fondo nocturno con manchas de color, logo de espía propio (SVG), avatares de color, **carta que se da vuelta**
    (mantener apretado para verla y soltar para taparla), **mesa redonda** con los jugadores alrededor, turno resaltado, reloj y
    burbujas con la última pista, votación en tarjetas, sello "ERA IMPOSTOR / ERA INOCENTE" con suspenso, confeti y sonidos (Web Audio).
  - **Pistas por turno**: el que tiene el turno escribe su pista (o toca "Ya la dije en la llamada") y pasa solo al siguiente.
    El tablero de pistas queda agrupado por vuelta. Con "1 o 2 vueltas" la votación arranca sola.
  - **Modos y reglas** (las elige el anfitrión y las ven todos): Clásico o **Infiltrado** (el impostor recibe otra palabra de la misma
    categoría y no sabe que es el impostor), **1 o 2 impostores** (desde 6 jugadores), ayuda para el impostor (nada, categoría o
    pista), tiempo por turno (libre, 30, 45 o 60 s) y **Última chance** (si lo descubren, puede adivinar la palabra y ganar igual).
  - **Eliminación por rondas**: echar a un inocente ya no termina la partida; sigue hasta que caen los impostores o quedan
    igualados con los civiles. Se puede votar "No sé, salteo"; empate = nadie sale. La votación se cierra sola cuando votan todos.
  - **Puntos de la sala**: civiles +2 si ganan, impostor +3 (+4 si adivina la palabra). Tabla al final de cada ronda y al terminar.
  - **12 categorías** con 30 palabras cada una (nuevas: Lugares, Profesiones, Cosas de casa y Argentina) y **palabras propias**
    del anfitrión. Las pistas del impostor ahora están en castellano y tienen sentido (antes había "wormhole", "poaching", "azogue"…).
- **Arreglos**:
  - Al volver el anfitrión al lobby, los invitados quedaban trabados en la pantalla de fin: ahora vuelven todos.
  - Los eliminados podían seguir votando.
  - Un empate en la votación no avisaba a nadie.
  - Si se cortaba el anfitrión, la sala quedaba trabada: ahora a los 12 s pasa el mando al primero conectado.
  - Recargar la página te sacaba de la partida: ahora "Volver a la sala" (o el mismo código) te devuelve a tu lugar.
  - El aviso de salida por `sendBeacon` no andaba con las reglas nuevas: ahora usa `onDisconnect` (📴 en el avatar).
  - Si un jugador se va en plena partida y un equipo se queda sin gente, la ronda se cierra sola.
- El anfitrión puede sacar jugadores desde el lobby. Portada nueva (`cap-game-022.webp`).

## 🍔 V24 — Tanda 1 de mejoras: Endless Runner y ¡Adrián Come!

- **Arte nuevo de comida** (`pages/games/kit/bg-comida.js`, compartido por los dos juegos): 38 dibujos vectoriales con contorno tipo
  sticker que reemplazan a los emojis (14 comidas, 7 sanas, 8 basuras, 8 power-ups y corazón) y 5 bichos con alas animadas.
  Cada sprite se dibuja una vez al tamaño real de la pantalla y después se copia: no pesa en celulares.
- **Endless Runner** (`juego-local-5.html`):
  - Corredor redibujado (contorno, sombreado, vincha que flamea, gotas de transpiración, estela en Modo Fit) y 5 escenarios con más
    profundidad: ciudad con faroles, parque con cerco, neón con carteles y reflejos en el piso, playa con velero y sombrillas, y el
    nuevo **Montaña nevada** con nieve que cae. Los pozos llevan conos y cinta de peligro.
  - **3 modos** con ranking propio: Clásico, Turbo (arranca a fondo, ×1,5) y Contrarreloj (60 s, más comida sana).
  - **Racha**: 12 comidas sanas seguidas = **Modo Fit** (imán, puntos ×2 y rompés los obstáculos por 6 s).
  - **¡CERCA!**: pasar un obstáculo raspando da puntos extra.
  - Dificultad: unos 2 s de carrera libre al empezar, rampa de velocidad más suave y nuevos patrones (respiro de comida sana,
    túnel de bichos).
- **¡Adrián Come!** (`juego-local-10.html`):
  - Adrián redibujado: mira la comida que se le acerca, abre la boca (y se le hace agua), lleva servilleta y remera con su "A".
    El fondo es una feria de comida nocturna (puestos con toldos, carteles de neón, guirnalda de luces) que amanece con los niveles.
  - **Sombras de aterrizaje** que marcan dónde va a caer cada cosa (verdes si es basura, que además larga olor).
  - **Comida dorada** (×5 y llena la panza) y combo visible con su multiplicador (tope ×4).
  - **3 modos** con ranking propio: Clásico, Contrarreloj (60 s, la basura resta 5 s) y Picante (difícil, 2 vidas, ×2).
  - Arreglos: el DASH no hacía nada con el dedo (ahora sube la velocidad al doble); el cielo cambiaba de golpe en el nivel 5
    (ahora es un degradé); la panza se vaciaba demasiado rápido en niveles altos (tope de hambre por segundo).
- Portadas nuevas de los dos juegos. Caché v26.

## 🏆 V23 — Online Casual y Ranked separados, Elo por juego, portadas reales y marcos por fuera

- **Online Casual y Ranked por separado** en los 18 juegos del SDK (mesa, Ahorcado, Ajedrez y los 8 de AVKit):
  - **Online Casual**: otra cola (`/avMatch/{juego}_{n}_c`), sala con `casual: true`, rivales al azar. No toca el Elo.
    Los desafíos de Social y las salas con código también son casuales.
  - **Ranked**: Elo propio de cada juego (`usuario.ranked[juegoId] = {elo, mejor, partidas, victorias}`, arranca en 1000, K 40 las
    primeras 10 partidas y después 24) y ligas: Bronce, Plata (1100), Oro (1250), Platino (1400), Diamante (1550) y Maestro (1700).
    Cada jugador publica su Elo en `players/{uid}/elo` y el visor calcula el cambio contra el promedio de los rivales.
  - El juego sigue mandando `mode: "ranked"` para cualquier partida online: el visor sabe qué sala era y paga el Casual como `casual` (sin ×1,5).
  - Tabla "🏆 Elo Ranked" en el ranking de cada juego online del visor (`leaderboards/{juego}__ranked`).
- **Bug del Ajedrez HD**: perder contra la IA bajaba el Elo (1200 → 1191). Ahora la IA, el mismo celu y el Casual nunca lo tocan.
  El modal tiene 4 modos (1P vs IA, 2P Mismo Celu, Online Casual, 🏆 Ranked). La barra muestra el Elo Ranked y la liga que lleva el portal.
  La clave vieja `av_chess_elo` ya no se usa.
- **Catálogo**: las tarjetas muestran SOLO, LOCAL, CASUAL y RANKED en vez del "Online" genérico.
- **Ranking Global por cuenta**, con 4 pestañas: ⭐ Nivel (XP), 🏆 Victorias Ranked, 🔥 Racha de misiones (días seguidos completando una
  diaria) y 🥇 Copas y ligas (suma de las ligas alcanzadas en cada juego). Van en el perfil público (`ranking/{uid}`).
- **Portadas reales**: 45 juegos viejos tenían el botón de play amarillo, un ícono, o el "2048" de otro juego (Nonograma, 15 Puzzle,
  Sudoku). Ahora son capturas del juego en WebP (`assets/thumbs/cap-game-0NN.webp`). Space Shooter, Asteroids y Galaga van aclarados.
  Destacados y Todos los juegos usan la misma tarjeta.
- **Duplicados archivados** (`archivado: "<id nuevo>"`, no salen en el catálogo pero se siguen jugando por link y avisan cuál es la versión
  nueva): Breakout Neon (→ Arkanoid), 2048 (→ 2048 Duelo), Retro Racer Clásico y 8-Bit Quest Clásico. Endless Runner e Infinite Runner son
  juegos distintos y quedan los dos. Tower Defense y Titan Clash también.
- **Marcos de perfil por fuera del círculo**: los de aro (Plata, Oro Fino, Neón Cian, Cadena, Pixel, Geométrico, Hielo, Neón Doble, Oro Rosa,
  Fuego, Runas, Aro Neón…) llevan `aro` (radio interno) y se agrandan hasta quedar afuera de la foto, con brillo. Los orgánicos (Laureles,
  Flores Doradas, Ramas, Alado, Luna…) siguen sobre el borde. Más aire en la caja del estudio.
- **Bugs en vivo**:
  - 8 Ball Pool: la tarjeta dice "Online Casual 1 vs 1", y el archivo suelto vuelve al visor.
  - Tower Defense: la vida de los enemigos crece 11,5% por oleada desde la 12 (antes 17%), y dan más oro por enemigo y por oleada.
  - Sin carteles "+0 XP · +0": si ya se cobró el tope del día, se dice eso.
  - 8-Bit Quest y los demás de AVKit: no repiten el título adentro del visor. El ranking aclara que el récord se guarda al terminar la partida.
- Pruebas: `tests/e2e/elo.test.js` (perder con la IA del ajedrez no toca el Elo, el Casual tampoco, el Ranked sí), regla `players/{uid}/elo`
  en `reglas/database.test.js` y un test estático de archivados y portadas repetidas.
- **Reglas de Realtime Database**: nueva validación `rooms/{id}/players/{uid}/elo` (número de 100 a 4000). Hay que publicarla a mano.
- Caché `altovicio-v25`, `?v=25`.

## 🧪 V22.2 — Pruebas automáticas en cada pull request + arreglos de las pruebas reales (videos)

- **Pruebas automáticas** (`tests/`, ver `CLAUDE.md` §12). Corren solas en GitHub con cada pull request a `main` (`.github/workflows/pruebas.yml`)
  y nunca tocan la base real (emuladores de Firebase):
  - sin navegador: catálogo (ids y nombres sin repetir, juegos y portadas que existen, skins del AVKit = catálogo, kit al día),
    `?v=` igual en index/visor/Social/`sw.js`, todo lo de `PRECARGA` existe, reglas válidas, sin fuentes prohibidas, claves de localStorage;
  - reglas de Realtime Database: los 111 casos de V22 (salas del SDK, ajedrez/pool/PPT, Gartic, Gartic Phone, Impostor);
  - en Chromium: Ranked real entre dos navegadores (jugadas, trampas, emotes, un tercero), bot a los 6 s, sala con código,
    Gartic / Gartic Phone / Impostor / ajedrez con código, nombre del bot en los 7 juegos de mesa y el ajedrez, premio de Tower Defense
    y las 71 páginas sin errores de JavaScript ni scroll horizontal en 390×844.
- **Tower Defense pagaba en cada oleada**: cada oleada mandaba `bg-score` y el visor lo contaba como una partida ("Partida terminada: +5 XP +5 🪙"
  a mitad de partida, y se gastaba el tope diario). Ahora el puntaje va una vez: al caer la base o al salir a mitad de partida (menú / reiniciar).
- **Ajedrez contra el bot del Ranked**: la barra del tablero volvía a decir "IA Club (1350)" al repintarse; ahora conserva el nombre del bot (`avBotNombre`).
- **Nombres repetidos en el catálogo**: los dos 8-Bit Quest y los dos Retro Racer eran juegos distintos con el mismo nombre. Los viejos del BG Kit
  ahora se llaman "8-Bit Quest Clásico" y "Retro Racer Clásico" (mismos ids, no se pierden récords).
- Visor: el iframe del juego permite `focus-without-user-activation` (la consola mostraba un error de permisos al abrir el menú de los juegos del BG Kit).
- Caché `altovicio-v24`, `?v=24`. No cambian las reglas de Firebase.

## 🧹 V22.1 — Bugs chicos: nombre del bot, aviso de versión nueva y emotes con la hora del servidor

- **El bot se llama igual en todos lados**: en Cuatro en Línea, Ludo, Generala, Ocho Loco, Batalla Naval, Damas y Tutti Frutti
  el rival del bot de 6 s usa el nombre de la barra de jugadores (antes decía "Bot Pro", "IA Naval", "IA Difícil"…).
  Cada juego guarda el nombre en `avBotNombre` desde `avContraBot(d)`; un Solo común lo borra y vuelve al nombre de siempre.
- **Aviso de versión nueva en la app**: `js/pwa.js` registra el service worker (antes estaba copiado en index, visor y Social).
  Cuando se instala una versión nueva aparece "Hay una versión nueva de AltoVicio" con el botón **Actualizar** (no recarga solo,
  para no cortar partidas). Si la app queda abierta, al volver a ella busca versión nueva cada 30 min.
- **Emotes con la hora del servidor**: los emotes viejos se descartan con `.info/serverTimeOffset`. Con el reloj del celu corrido
  se perdían todos los emotes (probado con un celu adelantado 2 h: antes no llegaba ninguno).
- Impostor, Dibujá y Adiviná y Gartic Phone: el emoji del nombre ya no puede salir vacío.
- `AGENTS.md`: corregida la descripción del service worker. Caché `altovicio-v23`, `?v=23`. No cambian las reglas de Firebase.

## 🔐 V22 — Salas online blindadas: nadie juega por otro ni se mete en salas ajenas

- **Asientos reservados** en las salas del SDK (`/rooms/{id}/seats/{n} = uid`): cada jugador reserva el suyo antes de entrar y las
  reglas no dejan pisarlo. Arregla que dos jugadores que entraban a la vez a una sala con código quedaran en el mismo asiento.
- **Cada jugada y cada emote llevan el asiento de quien los manda**: las reglas lo exigen y el visor (`aplicarEv()` en `js/av-portal.js`)
  descarta cualquier jugada con un asiento ajeno. Antes, un jugador podía mover las fichas del rival escribiendo directo en la base.
- **Nadie se suma a una sala ajena**: para sentarse, la sala tiene que estar esperando, tener lugar y, si es un desafío, ser el invitado.
  El anfitrión ya no puede reescribir la sala (solo crearla y borrarla).
- **Salas viejas cerradas a sus jugadores**: Ajedrez y Pool con código, Piedra Papel Tijera, Dibujá y Adiviná, Gartic Phone e Impostor.
  Antes de empezar, cualquiera puede leer el lobby para unirse; después, solo los de adentro. Las cartas de Impostor las reparte solo el anfitrión
  y el chat lo leen solo los jugadores. Si la partida ya empezó o la sala está llena, el juego avisa ("La partida ya comenzó", "La sala está llena").
- Impostor: al irse el anfitrión, la salida y el traspaso van en una sola escritura (por separado, las reglas nuevas lo rechazaban).
- `sw.js`: las portadas se guardan con el mismo `?v=` que pide el catálogo (antes no coincidían y sin conexión no se veían).
- Probado con los emuladores: 111 controles de reglas (contra las reglas de V21, 43 de esas trampas pasaban), Ranked real entre dos navegadores,
  bot a los 6 s, sala con código (un tercero recibe "llena"), Gartic, Gartic Phone, Impostor y ajedrez con código.
- **Publicar `firebase/database.rules.json` a mano apenas se une** (las de Firestore no cambian). Hasta que se publiquen, el Ranked nuevo
  no puede sentar al segundo jugador. Caché `altovicio-v22`, `?v=22`.

## 💬 V21 — Capa social y competitiva: emotes, Perfil & Social, bot a los 6 s y salas con código

- **Emotes en partida** (los 18 juegos): botón 💬 en la barra del visor con 6 reacciones (`¡Buena jugada!`, `GG`, `😱`, `🔥`, `😂`, `⚡`).
  En Ranked / sala privada viajan por `/rooms/{roomId}/emotes` y aparecen 2,5 s como burbuja sobre el avatar del que lo mandó.
  En Solo, el bot contesta a tus emotes y reacciona de vez en cuando a los carteles de la partida y al final.
- **Barra de jugadores** en el visor (reemplaza el título mientras hay partida): avatar con su **marco**, nombre y 🤖 para el bot.
  Cada jugador publica un `look` chico (`players/{uid}/look`) para que los rivales lo vean.
- **Perfil & Social**: 4 marcos nuevos (`neon_ring`, `gold_crown`, `fire_aura`, `pixel_frame`), 3 banners de perfil y 3 títulos
  (Estratega, Rey del Ludo, Leyenda Retro). Pestaña nueva en la tienda del lobby, sección nueva en "Personalizar" de cada juego,
  y `bg-buy` acepta `perfil_<id>` (cobra precio y nivel del catálogo). Funciones nuevas `Storage.comprarAccesorio` / `equiparAccesorio`.
- **Bot a los 6 s**: si nadie entra a tu sala de Ranked, el portal suelta el lugar de `/avMatch` y manda `AV_MATCH_BOT` con un perfil
  simulado. Juegos de mesa y cartas: arranca su modo contra la IA. Arcade: duelo contra un puntaje simulado que sigue tu ritmo.
  Ahorcado: el bot resuelve las mismas palabras a su ritmo. **Se paga como Solo** (sin ×1,5 ni victorias Ranked).
- **Sala Privada (Código)**: botón 🔑 en el visor. Crea un código de 4 caracteres (`/avCodigos/{COD}`, vale 3 h) que sirve desde
  cualquier celu y cualquier juego (te lleva al juego de la sala). Usa el mismo camino que los desafíos de Social (`?avroom=`).
- **Auditoría táctil** (8-Bit Quest, Bullet Hell, Apex Predator, Rhythm Master, de 360 a 430 px de ancho): ningún botón baja de 48 px
  (el "arma" de 8-Bit Quest medía 45 px en 360), los controles no tapan el HUD ni el lienzo y no hay scroll horizontal.
- **Reglas de Firebase** (`firebase/database.rules.json`): `rooms/$room/emotes`, `players/$uid/look`, lectura de salas con código y
  `/avCodigos`. **Hay que publicarlas a mano** en la consola.
- Caché `altovicio-v21` y `?v=21`.

## 🕹 V20 — 8 juegos arcade con controles táctiles, Duelo Ranked y skins

- **8 juegos nuevos** en `pages/games/` (catálogo `game-068` a `game-075`), adaptados de 90s-games (licencia MIT, aviso conservado
  en cada archivo) y rehechos para celular vertical, sin dependencias (`../lib/` no se usa) y 100% offline:
  - **8-Bit Quest** (Acción & RPG): run & gun con cruceta, SALTAR, DISPARAR y selector de armas (Blaster, Triple, Láser, Ráfaga); niveles generados.
  - **Chip-Tune Battle** (Acción & RPG): duelo RPG 1v1 con Atacar / Defender-Contraatacar / Especial; 1P vs IA (aprende tus costumbres),
    2P Mismo Celu (elegís a escondidas y pasás el celu) y Online Ranked con `AV_SEND_MOVE {accion, ronda}`.
  - **Titan Clash** (Estrategia): Tower Defense tocando el mapa; 3 torres con mejoras y venta, titanes cada 5 oleadas.
  - **Retro Racer** (Arcade): acelera solo, ◀ ▶, TURBO y FRENO, combos por pasar finito, aceite y nitro.
  - **Bullet Hell** (Arcade): la nave sigue al dedo en forma relativa (no se tapa), disparo automático, roce, bombas y jefes.
  - **Apex Predator** (Acción & RPG): arrastre como palanca invisible, embestida con un toque, hambre y evolución.
  - **Rhythm Master** (Arcade): 4 carriles táctiles grandes, 3 canciones chiptune sintetizadas, ventanas en milisegundos.
  - **Cyber Breach** (Estrategia): puzzle de hackeo con firewalls, virus ICE, EMP y medidor de rastreo.
- **AVKit V20** (`pages/games/kit/avkit.js` + `avkit.css`, copiado en cada juego con `inyectar-avkit.py`): `AltoVicioGamepad`
  (botonera multitouch, arrastre relativo y toques sobre el lienzo), `avLienzo` (escala a cualquier pantalla), bucle fijo a 60 pasos,
  menú, Duelo Ranked por puntaje (misma semilla y mismo tiempo, `AV_SEND_SCORE` en vivo), sonidos y vibración.
- **Ranking semanal de amigos** en los 8 (`rankingSemanal: true`, el puntaje va en `AV_MATCH_END`).
- **Skins** (4 por juego, 3 pagas) compradas desde adentro del juego con `bg-buy`; el visor cobra siempre el precio del catálogo
  y el juego las equipa con el mensaje nuevo `AV_EQUIP_ITEM`. También se ven y compran en "Personalizar".
- **Portal:** categoría "Acción & RPG"; "Desafiar" ofrece 18 juegos; `MOVE` acepta `{accion 0-2, ronda}`.
- **Reglas de Firebase:** sin cambios (los mensajes nuevos entran en `/rooms/ev` y `/semanal` como antes).
- Caché `altovicio-v20` y `?v=20`; los 8 juegos y sus portadas se guardan al instalar.

## 🃏 V19 — 5 juegos nuevos con AltoVicio SDK: Ocho Loco, Batalla Naval, Damas, Tutti Frutti y 2048 Duelo

- **5 juegos nuevos** en `pages/games/` (catálogo `game-063` a `game-067`), todos con Ranked online, Mismo Celu y Solo,
  vista previa que se juega sola (`?preview=1`) y desafío desde Social (`?desafio=1`):
  - **Ocho Loco** (`ocho-loco.html`): de 2 a 4 jugadores, mazo con semilla de la sala, saltos, reversa, +2, comodín y +4.
    Si alguien abandona, la partida sigue sin él.
  - **Batalla Naval** (`batalla-naval.html`): la flota se compromete con un hash SHA-256 al empezar y se revela al final,
    así nadie puede mover sus barcos a mitad de partida; cada disparo lo contesta el que defiende.
  - **Damas** (`damas.html`, escrito de cero): captura obligatoria, saltos en cadena (de a uno, animados) y dama voladora;
    IA fácil y difícil (alfa-beta); tablas a las 50 jugadas de damas sin comer; botón para rendirse.
  - **Tutti Frutti** (`tutti-frutti.html`): las mismas letras para todos; cuando alguien dice ¡BASTA! a los demás les quedan 5 s.
    Las palabras de los otros se muestran escapadas.
  - **2048 Duelo** (`2048.html`): las mismas fichas para los dos y 2 minutos; gana quien suma más. Clásico sin reloj para 1 jugador.
- **Lo que se cambió de los juegos pegados:** el "online" de los originales era simulado (el 2048 inventaba el puntaje
  del rival y pagaba igual). Ahora todo va por `/rooms` con los mensajes nuevos `AV_SEND_FLEET`, `SHOT`, `ANSWERS` y `SCORE`
  (más `MOVE` y `STATE`), validados en `js/av-portal.js`.
- **Animaciones (`[CLAUDE-HOOK]`):** chispas, carteles ("¡HUNDIDO!", "¡DAMA!", "¡BASTA!", "¡2048!"), cartas que vuelan al pozo,
  fichas que se deslizan, explosión y salpicadura en el radar, destello al frenar la ruleta y al fusionar fichas.
  Bloque común AVKit copiado en cada juego: sonido Web Audio, carteles, confeti, sala Ranked (`AVRoom`).
- **Ranking semanal de amigos (2048):** el mejor puntaje de la semana se guarda en `/semanal/{juego}/{semana}/{uid}`
  (solo cuentas de Google, nunca más bajo que el anterior) y la ficha del juego muestra un podio de amigos.
- **Catálogo por categorías:** Mesa, Cartas y Palabras (además de las que había), con etiquetas de jugadores
  (`1P`, `2P Local`, `2-4P`, `Online`) en las tarjetas. Wordle y Ahorcado pasan a Palabras; Cartas, a Cartas.
- **Tienda:** dorsos de cartas (`card_back`, nuevo tipo; `?card_back=` y `AV_EQUIP_CARD_BACK`) y tableros nuevos para los 5 juegos.
- **Desafíos:** "Desafiar" ofrece los 10 juegos.
- **Reglas de Firebase (hay que publicarlas):** solo los jugadores de una sala la leen y escriben sus eventos; `/semanal` nuevo.
- Caché `altovicio-v19` y `?v=19`; los 10 juegos se guardan al instalar y abren sin conexión.

## 🔊 V18 — Pulido general: sonido nuevo, carteles de turno, duelo de Ahorcado en el mismo celu y modos del Ajedrez

- **Sonido sintetizado (Web Audio, sin archivos)** en Cuatro en Línea, Ludo, Generala y Ajedrez, en lugar de los beeps:
  - ficha que cae, dado que rebota en el cubilete, paso, seis, captura, ficha que llega a casa y jugada anotada;
  - victoria con acorde ascendente y derrota suave (más confeti y vibración al ganar);
  - el botón de sonido de cada juego sigue funcionando (el Ajedrez ahora tiene el suyo, 🔊).
- **Cartel de turno en Mismo Celu:** "Turno del Jugador 2", "Turno de Azul", "Turno de las Negras"… en el color de quien juega,
  así nadie duda de a quién le toca después de pasar el celu.
- **Ahorcado:** modo nuevo **"Duelo 2 jugadores"** en el mismo celu.
  - Cada uno escribe una palabra secreta (oculta, con una pista opcional) y el otro la adivina.
  - Gana quien la adivina con menos errores; paga como `local`.
  - El modo de 1 jugador por categorías sigue igual.
- **Ajedrez:**
  - modos con nombres claros: **1P vs IA**, **2P Mismo Celu** y **Online Ranked** (la sala con código para jugar con un amigo queda abajo);
  - 3 temas nuevos que se compran con VicioCoins (`bg-buy`), con tablero y piezas: **Obsidiana**, **Sakura** y **Dunas**.
    Los tableros también están en el panel "Personalizar" del visor.
- Caché `altovicio-v18` y `?v=18`.

## ⚔️ V17 — Ahorcado y Ajedrez con AltoVicio SDK, desafíos desde Social y service worker revisado

- **Ahorcado y Ajedrez HD con AltoVicio SDK:**
  - el premio sale de `AV_MATCH_END` según `ECONOMY_MODE`;
  - `bg-score` solo guarda el récord y el ranking, así no se cobra dos veces;
  - botón "Salir" que vuelve al lobby;
  - tablero / escenario por `?skin=` y en vivo desde el panel "Personalizar" del visor, con variables CSS;
  - lo comprado en la tienda del juego (`bg-buy`) y en el panel del portal vale en los dos lados.
- **Ajedrez:**
  - Ranked con rival al azar por `/rooms`; la sala con código sigue igual;
  - 2 tableros nuevos (Mármol Real y Arrecife Coral) y piezas Rubí y Plata;
  - Contra la IA paga como Solo (Novato = fácil, Gran Maestro = difícil).
- **Ahorcado:** Duelo online. Los dos adivinan las mismas 5 palabras y gana quien suma más puntos.
- **Desafíos estilo Plato:**
  - botón "Desafiar" en la lista de amigos y en el chat;
  - se elige uno de los 5 juegos (Ajedrez, Cuatro en Línea, Ludo, Generala, Ahorcado);
  - se crea una sala privada en `/rooms` y le llega al amigo una tarjeta con "Unirse";
  - los dos entran directo a la misma partida.
- **Arreglos en las salas:**
  - el primer "se desconectó" / "abandonó" de un rival se perdía;
  - después de una partida Ranked no se podía buscar otra sin recargar.
- **`sw.js` (caché `altovicio-v17`):**
  - Firebase (Realtime Database, Auth, Firestore) y las rutas `/__/` nunca se interceptan ni se guardan;
  - las páginas se guardan sin query (antes cada desafío dejaba una copia);
  - las cachés viejas se borran al activarse.
- No hay reglas nuevas de Firebase: `rooms` ya cubre los desafíos (si todavía no publicaste las de V16, hacelo).

## 🎲 V16 — Juegos de mesa con AltoVicio SDK: Cuatro en Línea, Ludo y Generala

- **3 juegos nuevos** en `pages/games/`: `cuatro-en-linea.html`, `ludo.html` y `generala.html` (catálogo `game-060` a `game-062`). Cada uno tiene Ranked online, Mismo Celular (2 a 4 jugadores, sin internet) y Solo contra bots.
  - Acabado visual: tablero con relieve, fichas que caen y rebotan con chispas, dados con puntos de verdad y efecto cubilete, fichas de Ludo que avanzan casilla por casilla y explotan al comerlas, y cartel al anotar Escalera, Full, Póker o Generala (con confeti).
  - Vista previa del catálogo (`?preview=1`): bots que juegan solos.
- **Visor unificado** (`js/av-portal.js`, en `pages/juego.html`):
  - en el celular el juego ocupa toda la pantalla;
  - recibe por URL el tablero y los dados equipados (`?skin=&dice=`);
  - "Salir" (`AV_EXIT_GAME`) vuelve al lobby, y el botón Atrás de Android o del navegador pregunta antes de salir.
- **Economía por etapas** (`ALTOVICIO_CONFIG.ECONOMY_MODE` en `js/storage.js`):
  - `LAUNCH_BOOST` (activo): VicioCoins por cada partida en cualquier modo, con tope de 30 partidas por día.
  - `PLATO_DAILY`: VicioCoins solo por ganar Ranked, hasta 3 por día. Solo y Local suman XP y estadísticas.
  - Widget de progreso del día en el lobby. Los juegos no tocan las monedas: solo avisan `AV_MATCH_END`.
- **Tienda de tableros y dados:** botón "Personalizar" en el visor. El primer toque muestra la vista previa en la partida y el segundo lo compra con VicioCoins. Se guarda en `items_juegos` y `equipo_juegos`.
- **Salas Ranked** en Realtime Database (`/rooms`, `/avMatch`):
  - emparejamiento automático de 2 a 4 jugadores, con identidad de Google o anónima;
  - aviso si un rival se desconecta, vuelve o abandona, y reconexión sola al volver a abrir la app.
- **App sin conexión:** el service worker guarda el shell y los juegos con "primero la caché" y se actualiza en segundo plano. Solo y Mismo Celular andan sin internet.
- `CLAUDE.md`: arquitectura estándar de los juegos y protocolo completo `AV_*`.
- **Hay que publicar `firebase/database.rules.json`** en la consola (Realtime Database → Reglas) **después** de aceptar el pull request. Sin eso, el Ranked de estos 3 juegos no conecta.

## 🎨 V15.4 — Rediseño e integración de juegos casuales y de lógica (A10 · G1 a G6)

- **Ahorcado HD (`pages/games/juego-local-40.html`, G1)**: diseño vertical completo (560×820) que aprovecha toda la pantalla en celular (`390×844`), escenario de cápsula de contención energética con personaje guardián ilustrado que reacciona y pierde piezas de escudo con cada error, más de 240 palabras en 8 categorías con pistas y cosméticos desbloqueables con VicioCoins vía `bg-buy` (sin leer `bandagamer_usuario_v2`).
- **Snake HD (`pages/games/juego-local-1.html`, G2)**: pradera orgánica con mosaico de césped, flores y bordes de piedra redondeada, serpiente con cuerpo de curva continua, escamas, ojos que siguen la fruta y lengua bífida animada, 5 frutas ilustradas en Canvas, cosméticos por `bg-buy` y demo automática en `?preview=1`.
- **Memory Match HD (`pages/games/juego-local-3.html`, G3)**: nuevo dorso de cartas con emblema **AV · AltoVicio** (reemplaza el antiguo "BG"), 18 íconos SVG vectoriales propios a todo color, 4 dificultades con ranking por tiempo y dorsos desbloqueables por `bg-buy`.
- **Doodle Jump HD (`pages/games/juego-local-13.html`, G4)**: cielo dinámico que asciende desde el atardecer hasta el espacio profundo con nubes y estrellas, personaje ilustrado con gorro hélice / cohete, resortes animados, monstruos alados y cosméticos por `bg-buy`.
- **Curve Fever HD (`pages/games/juego-local-26.html`, G5) y Color Flood HD (`pages/games/juego-local-21.html`, G5)**: arenas con grilla holográfica / tablero de cristal biselado, ondas animadas, estelas y paletas personalizables con VicioCoins (`bg-buy`), más celebración de fuegos artificiales al ganar.
- **Piedra Papel Tijera Táctico (`pages/games/juego-local-22.html`, G6)**: IA adaptativa con memoria de Markov y radar en vivo de tendencias, habilidades tácticas con energía (*Golpe Crítico ×2*, *Escudo*, *Escáner*), emblemas vectoriales por `bg-buy` y **Salas Online 1v1** en Firebase Realtime Database con `asegurarIdentidad()` y soporte de invitación por `?room=`.

---

## 🚀 V15.3 — Gráficos detallados y nuevos niveles en juegos de acción (A4, A5, A6, A7)

- **A4 · Maze Runner (`juego-local-31.html`)**: se amplió el radio de iluminación de la antorcha y el área revelada, se suavizó la penumbra para que el laberinto nunca quede totalmente negro, se agregaron baldosas de piedra con juntas y muros 3D con bloques, y se dibujaron los objetos (gemas, llaves, relojes de arena, antorchas y mapas) en canvas con destellos visibles aún en zonas oscuras.
- **A5 · Tower Defense (`juego-local-16.html`)**: se dibujaron en canvas las 5 torres (cañón con retroceso y doble tubo en nivel máximo, aguja criogénica de hielo, emisor láser, búnker de mortero y bobina Tesla con rayos), los 5 tipos de enemigos orientados hacia su dirección de avance (dron de asalto, caza delta rápido, blindado con orugas, mutante regenerador y mecha jefe) y el castillo de la base. En celulares en vertical, el tablero transpone su grilla a `10×16` para aprovechar casi toda la pantalla (`386×617 px` en `390×844`).
- **A6 · Geometry Dash (`juego-local-17.html`)**: se sumaron 5 niveles nuevos hechos a mano (8 niveles en total: *Primeros Pasos, Neón, Caos, Pulso Eléctrico, Gravedad Cero, Supernova, Hiperespacio* y *Demonio Vicio*) con velocidad, BPM y dificultad crecientes, más selector en grilla de 2 columnas.
- **A7 · Space Shooter (`juego-local-4.html`) y Asteroids (`juego-local-14.html`)**: se reemplazaron las figuras geométricas simples por ilustraciones detalladas en canvas para las naves del jugador, drones de escolta, los 5 tipos de cazas/acorazados enemigos, el jefe insignia, los platillos voladores y los asteroides facetados con cráteres y vetas minerales (y se quitaron las scanlines de Asteroids).

---

## 🎨 V15.2 — Limpieza de marca vieja y fuentes Outfit (A8)

- **Retro Racer (`juego-local-44.html`) y Endless Runner (`juego-local-5.html`)**: se quitó la sigla `"BG"` del auto y de la remera del corredor, y se cambió el cartel `"BANDA GAMER"` de la ruta por `"ALTO VICIO"`.
- **Tipografía unificada (`Outfit` y `Plus Jakarta Sans`)**: se reemplazaron todas las referencias restantes a `Orbitron` y `Rajdhani` por `Outfit` en los 15 juegos que aún las nombraban (`juego-local-6, 8, 9, 16, 19, 20, 21, 22, 29, 30, 32, 35, 40, 42, 44`) y en la precarga de fuentes de `pages/games/kit/bg-kit.js`.

---

## 🎱 V15.1 — 8 Ball Pool: VicioCoins, salas con identidad y carteles en vertical (A1, A2, A3, A9)

- **A1 · Carteles (`#toast`) en vertical**: ahora hacen salto de línea automático y achican la tipografía en pantallas angostas para que avisos largos (*"✋ Falta del rival… ¡Bola en mano!"*) nunca se salgan de la pantalla.
- **A2 + A9 · Salas online de Pool (`gameRooms`) con identidad**: cada jugador entra con `asegurarIdentidad()` (cuenta de Google o anónima de Firebase Auth) usando su `uid` en lugar de `bg_anon_id`. En `firebase/database.rules.json`, `gameRooms` ahora exige `auth != null` (publicar la regla en la consola de Firebase **después** de aceptar el pull request).
- **A3 · Tienda de Pool unificada con VicioCoins**: se eliminó la billetera propia del pool (`bg_pool_v2.coins`). Los tacos, mesas y bolas ahora se compran a través del portal con `{type: "bg-buy", item, price}` y se guardan en `usuario.items_juegos["game-055"]`. Los artículos comprados con la billetera vieja se conservan y sincronizan automáticamente al migrar.
- **Vista previa (`?preview=1`)**: modo demostración automático sin sonido ni menús superpuestos para el catálogo.

---

## 🛍️ V15 — Tienda ilustrada (estilo Plato)

- **107 ítems nuevos dibujados**, a partir de las láminas de Román: 36 marcos, 13 fondos de perfil, 17 para la cabeza, 6 para los ojos, 7 para la cara, 3 para la boca, 6 para el cuello, 4 para la espalda (alas, espadas) y 15 pins.
- **Categorías nuevas:** Fondos de perfil, Cara, Cuello, Espalda y Pins. El fondo se ve detrás de tu tarjeta de perfil, en el perfil público que ven los demás y en el estudio de la tienda.
- **Tarjetas de la tienda estilo Plato:** el ítem dibujado grande sobre una baldosa del color de su rareza (los marcos, sobre tu avatar solo). "Probar en mi avatar" lleva la vista al estudio en el celular.
- **Ítems viejos (SVG y aros CSS):** se dejan de vender; quien ya los compró los conserva y los puede seguir usando.
- El arte está en `assets/tienda/` (`acc/`, `marcos/`, `fondos/`, WebP con fondo transparente) y el catálogo en `window.TIENDA_ILUSTRADA` dentro de `js/avatar.js`, con la posición de cada ítem sobre el avatar.
- No hace falta tocar Firebase: los accesorios nuevos entran en el mismo campo `accesorios` del perfil.

### También en V15
- **Ajedrez HD** (diseño, IA y cosméticos de Gemini/Argon 4, integrado por Claude):
  - piezas vectoriales y 4 niveles de IA de verdad distintos (profundidad y tiempo);
  - reloj, pistas, barra de evaluación y cosméticos (piezas, tableros y fondos) que se compran con VicioCoins **a través del portal**;
  - online con identidad: las jugadas se validan y se guardan en orden, así que si recargás volvés a la partida. Un tercero no puede entrar y el chat no permite inyectar código.
- **Compras dentro de los juegos:** mensaje nuevo `bg-buy` → `Storage.comprarItemJuego` (el juego nunca toca las monedas).
- **Fuera los 7 juegos externos** (Krunker, HexGL, Diep.io, 1v1.lol, Smash Karts, Narrow One, Shell Shockers): el catálogo queda con 48 juegos propios.
- **BG Kit en celular:** la barra de arriba pasa a una sola fila compacta. Los juegos ganan mucho espacio (Space Shooter: del 32% al 70% de la pantalla; Piano Tiles: del 53% al 86%). Los juegos horizontales muestran un único aviso de "girá el celular".
- **App instalable:** `manifest.webmanifest`, íconos de 512 px y maskable, y service worker que abre el portal y los juegos ya visitados sin conexión. Es el primer paso para Play Store.
- **Reglas de Realtime Database:** `chessRooms` exige identidad. Hay que publicarlas en la consola **después** de aceptar el pull request.
- `TAREAS.md`: reparto del trabajo entre Claude Code, Antigravity y Gemini.
## 🎱 V14.3 — Mejoras de UX y controles en 8 Ball Pool

- **Mesa horizontal como vista principal**: en celular vertical aparece el aviso animado *"Girá el celular para jugar mejor"* (con botón rápido a horizontal) y al tocar *Jugar* / entrar a una sala online se intenta pasar a pantalla completa y bloquear la orientación horizontal (`requestFullscreen()` + `screen.orientation.lock('landscape')`). La vista vertical queda como respaldo.
- **HUD superior en vertical rediseñado**: las tarjetas de jugador ahora usan dos filas en pantallas angostas/verticales (avatar + nombre arriba y las 7 bolitas abajo dentro de cada tarjeta), evitando que los nombres se corten a una letra o que las filas de bolas se pisen en el centro.
- **Taco real en la barra de fuerza (`#ptrack`)**: `#pcue` ahora dibuja en canvas un taco completo con punta de tiza redondeada, suela, virola blanca, flecha de madera cónica, rosca, antebrazo con el diseño del taco equipado en la tienda, grip y culata de goma, retrocediendo al cargar fuerza y golpeando la bola de referencia al soltar.
- **Línea de puntería corta con desvanecimiento**: la guía (`drawGuide`) se acortó a ~1/4 de la mesa con degradado hacia la punta en todas las dificultades, mostrando la bola fantasma y las líneas cortas de desvío solo cuando toca una bola dentro de ese alcance. La opción *"Guía larga"* queda apagada por defecto en pausa y deshabilitada en partidas online.
- **Rueda de ajuste fino (`#fwheel`)**: rediseñada más fina y compacta con leyenda *"AJUSTE FINO ↕"*, sensibilidad reducida a `dy * 0.00025` por píxel para correcciones milimétricas y cartel explicativo la primera vez que se juega.

---

## 🔐 V14.2 — Salas online cerradas (login anónimo)

- Impostor, Dibujá y Adiviná y Gartic Phone identifican a cada jugador antes de entrar a una sala: con su cuenta de Google o, si es invitado, con una **cuenta anónima** invisible (no se le pide nada). Su id en la sala es el de esa cuenta.
- **Reglas nuevas de Realtime Database** (`firebase/database.rules.json`): solo jugadores identificados pueden leer y escribir esas salas, y en Impostor **cada jugador solo puede leer su propia carta** (la palabra queda protegida de verdad, no solo escondida). El anfitrión puede leer la palabra para mostrar el resultado.
- El portal ignora las cuentas anónimas: un invitado que jugó en una sala sigue siendo invitado, con su progreso. Social sigue siendo solo con Google.
- Si alguien abre la misma sala en dos pestañas, se le avisa en vez de duplicarlo.
- Pool (`gameRooms`) y Ajedrez (`chessRooms`) siguen abiertos: son del área de Antigravity.
- **Orden de publicación:** primero se acepta el código (pull request) y recién después se publican las reglas de Realtime Database en la consola. Al revés, las salas dejan de andar hasta que llegue el código.

---

## 🔒 V14.1 — Seguridad y salas online

### Seguridad
- **Inyección de código en las salas online (crítico)**: en Impostor, Dibujá y Adiviná y Gartic Phone los nombres, el chat y las cadenas se insertaban como HTML. Como las salas se pueden escribir sin cuenta, cualquiera podía ejecutar código en el navegador de los demás jugadores (en el mismo dominio que el portal, con acceso a la sesión de Google). Ahora todo se escapa.
- **Impostor: la palabra ya no llega al impostor.** Cada carta va a `impost/{CODIGO}__sec/{jugador}` y cada uno lee solo la suya; la palabra y el impostor se revelan en el resultado.
- Reglas de Firestore: límite de tamaño en perfil público y ranking global (nombre ≤ 60, foto ≤ 120 KB).

### Salas online
- **Chat de sala en Impostor** (pantallas de juego y votación).
- **Traspaso de anfitrión real** en Impostor, Dibujá y Adiviná y Gartic Phone: antes, si el anfitrión se iba, en Impostor la sala quedaba trabada (el nuevo anfitrión no veía los botones) y en los juegos de dibujo se borraba la sala entera.
- Impostor: cancelar una votación o empatar ya no vuelve a mostrar la carta a todos.

### Social y marca
- Social: header con VicioCoins y nivel; amigos con su avatar real (también en la pestaña Amigos del juego).
- Fuentes Outfit / Plus Jakarta Sans en las salas online y Social (quedaba Orbitron/Rajdhani).
- Logo, `favicon.ico` e `icon-192.png` de AltoVicio (seguían siendo el logo "BG").

### Limpieza
- 61 miniaturas viejas sin uso (2,2 MB). Sitemap con los 48 juegos. "Destacados" muestra los juegos online.
- `AGENTS.md`: reglas para que Claude, Antigravity y Gemini trabajen sin pisarse.

### Cómo se probó
Emuladores de Firebase (Auth, Firestore y Realtime Database) con las reglas del repo: partidas de 3 jugadores en Impostor, traspaso de anfitrión en los juegos de dibujo, y cuentas de Google de prueba para amistad, chat, grupos, rankings y migración de invitado.

---

## 🛠️ V14 — Auditoría completa: economía, seguridad, móvil

### Economía (VicioCoins / XP)
- **Misiones diarias reales**: antes medían totales acumulados ("300 XP totales") y se volvían a cobrar todos los días sin hacer nada. Ahora "Jugá 1 partida hoy" y "Ganá 300 XP hoy" miden lo hecho en el día; "Marcá 3 favoritos" se cobra una sola vez.
- **Bonus diario y misiones guardados en la cuenta** (`usuario.diario`), no en el navegador: ya no se cobran de nuevo en otro dispositivo, en incógnito ni borrando datos. El día usa la hora local (antes UTC: en Argentina cambiaba a las 21 h).
- **Premios por partida con tope diario** (`Storage.premiarPartida`): 40 partidas y 10 récords premiados por día. Antes el tope era por visita (se reiniciaba recargando) y las monedas por partida no tenían límite.
- **XP y monedas por tiempo solo con actividad real**: si no tocás nada en 60 s el contador se pausa. Antes alcanzaba con dejar la pestaña abierta (~1200 XP por hora).
- Los premios se validan y cobran dentro de una transacción: no se pueden cobrar dos veces ni pasar otro premio desde la consola.
- El cartel "¡SUBISTE DE NIVEL!" ahora también aparece al subir con el bonus o las misiones (la función existía pero nadie la llamaba).

### Cuentas
- **El progreso de invitado ya no se pierde al entrar con Google**: la migración buscaba solo la clave V1 (`gor2games_usuario`), no la actual (`bandagamer_usuario_v2`).
- **El sitio funciona sin Firebase** (bloqueadores de anuncios, redes de colegio/empresa, sin conexión): antes quedaba en blanco con "firebase is not defined"; ahora entra en modo invitado.

### Avatares
- Nuevo `js/avatar.js` con el motor de avatares, compartido por el inicio, la página de juego y Social. Antes la página de juego mostraba "😊" en vez del avatar con accesorios y las burbujas de chat compradas no se aplicaban.
- El ranking global ahora guarda `accesorios` (antes todos aparecían con el avatar por defecto). El ranking de cada juego también los muestra.

### Seguridad (`firebase/firestore.rules` — hay que publicarlas en la consola)
- Amistades: ya no se puede escribir en la lista de amigos de otro sin una solicitud previa.
- Chat: solo se puede marcar un mensaje como leído (antes se podía reescribir el texto ajeno).
- Grupos: un miembro ya no puede cambiar el dueño.
- Rankings por juego: se valida el nombre (máx. 24) y que el puntaje sea positivo.

### Celular
- El botón ☰ quedaba medio fuera de la pantalla en 390 px; el menú no se cerraba al elegir una sección.
- El juego ahora ocupa casi toda la pantalla (antes ~490 px y los menús quedaban cortados).

### Otros
- Buscador + categoría combinados (antes buscar ignoraba la categoría y elegirla borraba la búsqueda); la búsqueda ignora tildes en tags.
- Juegos externos: ya no se ocultan si tardan más de 4 s en cargar; aparece "¿No carga? Abrilo en otra pestaña".
- Gartic y Gartic Phone avisan el código de sala (`bg-room`) para el botón "▶ Unirse" y completan el código al entrar desde una invitación.
- Imagen para compartir en redes (`assets/og-image.jpg`), que el index pedía y no existía.
- Textos residuales: "Banda Phone" → "Gartic Phone", "GorPlayer99" → "Jugador99". Fuentes Orbitron/Rajdhani que quedaban en el inicio y en la página de juego → Outfit / Plus Jakarta Sans. Logo unificado en la página de juego.
- Caché `?v=14`.

---

## 🕹️ V6 — Clásicos de los 90 (desde el zip de 90s-games, licencia MIT)

Del repositorio **90s-games** (MIT © 2026 Prateek, 114 juegos de un archivo) se eligieron los que no existían en la plataforma. Los originales eran muy básicos (sin controles táctiles, con bugs), así que se reescribieron desde cero sobre el BG Kit. Licencia y créditos en `docs/LICENCIAS-TERCEROS.md`.

- **Bodeguero (Sokoban)** — 29 niveles propios generados "jugando al revés" desde la solución; un solucionador independiente verificó que todos se resuelven en el mínimo de empujes indicado. Caminar tocando una casilla, deshacer ilimitado, aviso de caja trabada, estrellas por nivel. (El original traía 3 niveles triviales.)
- **Salta Rana (estilo Frogger)** — ruta con autos, camiones, colectivos y motos; río con troncos, tortugas que se sumergen y cocodrilos; 5 nidos, mosca de bonus, cronómetro y niveles más rápidos. Arreglado el bug del original (carriles de autos superpuestos con el río).
- **Retro Racer** — motor pseudo-3D nuevo (proyección de segmentos, como los arcades de la época): curvas, lomas, tráfico con adelantamientos, nitro, choques con el decorado y contrarreloj con checkpoints por Costa, Desierto y Ciudad Neón. (El original era una vista cenital con errores de dibujo.)
- **8-Bit Quest** — plataformas con scroll y look pixel-art real (se dibuja a 400×225 y se agranda nítido): 6 niveles, espada, bloques "?" y ladrillos, babosas, murciélagos, erizos y esqueletos arqueros, plataformas móviles, checkpoints y bandera. Un bot terminó los 6 niveles sin morir. (El original era una sola pantalla fija.)
- **Galaga + modo Invasores** — fusión con el Space Invaders del zip en vez de duplicarlo: formación que marcha y acelera, escudos que se desgastan, platillo misterioso y ranking aparte.

### Arreglos de diseño encontrados al probar con bots
- 8-Bit Quest: dos plataformas móviles se movían sincronizadas y la distancia entre ellas nunca bajaba de 5 casillas; ahora las vecinas se mueven en sentidos opuestos y se cruzan.
- 8-Bit Quest: una cadena de plataformas de 2 casillas se hizo de 3 (más justa en celular).

---

## 🎮 V5 — Los juegos, a fondo

### Reescritos desde cero con el BG Kit (antes eran código viejo con bugs)
- **Snake**: frutas especiales (oro, picante ×2, fantasma, reloj), combos, 5 skins, cola de 3 giros, modos Clásico / Sin bordes / Laberinto (8 niveles con portal).
- **Space Shooter**: 5 tipos de enemigos, jefe de 3 fases cada 5 oleadas, armas nivel 1–5 (drones y misiles), bombas, roce de balas, imán de ítems, control táctil relativo.
- **¡Adrián Come!**: barra de hambre, la panza crece (más lento, más ancho) y la ensalada lo deshincha; picante (quema la basura), estrella ×2, imán, turbo, trébol; lluvia de pizza cada 5 niveles; arreglado el error que cerraba el juego.
- **Endless Runner**: el peso es una mecánica: comida sana adelgaza (salto más alto, doble salto desde GORDO, multiplicador hasta ×3) y la chatarra que flota engorda. Agacharse, pozos, bichos que ondulan, escudo/zapatillas/imán, 4 escenarios con parallax. Patrones verificados con un bot hasta la velocidad máxima.
- **Breakout Neon**: 10 niveles diseñados + infinitos, ladrillos duros/metal/bomba/regalo/oro, 8 cápsulas, combos y modo **Avalancha** (la pared baja sin parar). Colisión con sub-pasos, rebote por un solo eje, velocidad vertical mínima y anti-atasco del metal. Verificado con bot hasta el nivel 26.
- **Memory Match**: cartas con giro 3D, reparto animado, 4 temas, 4 dificultades (nueva: Experto 5×6), combos, estrellas, control con teclado y "juego rápido".
- **Maze Runner**: niebla con antorcha y memoria de lo explorado, movimiento fluido con giro anticipado, gemas, llave y salida cerrada, relojes de arena, mapa, sombras que te persiguen, brújula. Verificado con bot hasta el nivel 31.

### Gráficos
- Nuevo post-proceso del kit (`BG.post`): resplandor (bloom), viñeta y scanlines; baja la calidad solo si el equipo no llega a ~42 fps y se puede cambiar desde la pausa.
- Aplicado a 27 juegos con valores por juego.
- En celulares en vertical, los juegos apaisados sugieren girar la pantalla.
- Rediseño visual de **Pong** (arena neón, red que late, fiebre de peloteo), **Asteroids** (rocas sombreadas con cráteres, nebulosas, planeta, nave nueva), **Geometry Dash** (sprites neón por nivel, siluetas en parallax, cubo con estela) y **Piano Tiles** (piano neón oscuro con ecualizador y notas).

### Bugs
- **Sudoku**: se cerraba si tocabas una tecla o el tablero en el instante entre elegir nivel y que se generara el tablero.

### Portadas
- Las 44 portadas no mostraban la captura del juego (bug de base64 en el generador). Regeneradas todas con captura real.

### Para agregar juegos
- `docs/AGREGAR-JUEGOS.md`: cómo pasarme juegos viejos para adaptarlos (formatos, licencias, qué hago, qué es factible).
- `pages/games/plantilla-juego.html`: plantilla comentada del BG Kit.

---

# Gor2Games V3 — Changelog (histórico)

## 🔧 V3.3 — Revisión de bugs (análisis completo del código)

### Críticos
- **Página Social no funcionaba** (`social.html`): `init()` llamaba a `Storage.leer()`, que no existe en la API pública. Fallaba dentro del try/catch, nunca se ejecutaba `initPresence` y todas las funciones de `Social` quedaban inertes (`_currentUid` null). Ahora usa `Storage.getUsuario()` y `Social` sigue directamente a Firebase Auth.
- **Visitas, perfil y presencia en `juego.html` iban al driver equivocado**: `auth.currentUser` es `null` los primeros ms de cada página, así que `Storage` elegía localStorage aunque estuvieras logueado. Nuevo `Storage.authListo`; todas las operaciones esperan a que Auth restaure la sesión.
- **Posible pérdida de XP/monedas**: si la lectura de Firestore fallaba (offline, permisos) se devolvía un usuario vacío y la siguiente escritura lo pisaba. Ahora la lectura lanza error y no se escribe nada.
- **Race conditions de XP/monedas/favoritos/tienda**: todas las escrituras pasan por `Storage.actualizarUsuario(fn)`, una transacción de Firestore serializada en una cola (soporta varias pestañas). 20 sumas concurrentes dan exactamente el total esperado.
- **Caché de usuario compartida entre cuentas**: se invalida al cambiar la sesión y está atada al uid. Antes, login/logout podía mezclar datos de invitado y de Google.
- **XSS almacenado**: nombres de usuario sin escapar en ranking, perfil, toasts, búsqueda y social. Fotos de perfil ahora validadas (solo `data:image` / `https`). Los `onclick="fn('${nombre}')"` se reemplazaron por `data-*` + delegación de eventos (un apóstrofe en el nombre rompía el JS).

### Sistema social
- Notificaciones globales: las solicitudes leían `fromUid/fromNombre` (el doc guarda `uid/nombre`) y el toast salía en cada snapshot; los chats leían campos que nunca se escribían (`lastSenderUid`, `lastTs`, `lastMsg`), por lo que no había avisos de mensajes. Alineado con `social.js`.
- Los 3 listeners se pisaban el mismo punto de notificación: ahora se combinan.
- Los toasts solo avisan de novedades posteriores a la carga (antes repetían las invitaciones viejas en cada página).
- Invitaciones: se borran al aceptar, se pueden descartar y vencen a las 2 h. Ya no se crea una sala RTDB "falsa" sin anfitrión: la sala real (código creado en 8 Ball / Ajedrez) se publica en la presencia vía `postMessage` y el invitado entra a esa sala.
- Ajedrez ahora aparece en la lista de invitaciones.
- Presencia: `initPresence` es idempotente (antes cada refresco de perfil borraba la presencia y acumulaba listeners de `.info/connected`); el estado "jugando a" sobrevive a reconexiones; se quitó el `goOffline` de `beforeunload` que pisaba el "online" de la página siguiente.
- `onChatsActivos` usaba `array-contains` + `orderBy`, que exige un índice compuesto no creado y fallaba en silencio: ahora se ordena en el cliente. Todos los `onSnapshot` tienen handler de error.
- Solicitudes: valida duplicados/auto-solicitud, se aceptan solas si la otra persona ya había enviado una, y se escriben en batch. Mensaje + metadata del chat también en batch, con límite de 500 caracteres.
- Marcar leído también al recibir mensajes con el chat abierto; la lista de chats se re-renderiza cuando llegan los nombres de amigos.

### Rendimiento
- `crearCardHTML` hacía 2 lecturas de Firestore **por card** (~130 por render). Ahora se leen usuario y visitas una sola vez (9 lecturas en la carga inicial).
- Los iframes de preview ya no quedan cargados en memoria tras el hover; se corrigió la carrera entre `mouseenter` y `mouseleave`.

### Otros bugs
- Botón de favorito: el `onclick` inline llamaba a `toggleFavorito()` (inexistente) y además había un listener por render. En la sección Favoritos no hacía nada. Ahora hay un único listener delegado, sincroniza todas las copias y evalúa logros.
- `irSeccion()` no existía (clic en tu propia fila del ranking tiraba error).
- `mostrarToastJuego()` no estaba definida: tiraba ReferenceError justo después de acreditar las +10 monedas.
- `verPerfilUsuario` leía el perfil privado (`usuarios/`) de otro usuario; ahora usa el público (`ranking/`).
- Tienda: precio y nivel se toman del catálogo (no del parámetro del botón) y la compra es atómica.
- Sidebar: faltaba "Casual" (5 juegos) y listaba Aventura/Deportes/Retro vacías; ahora se arma según el catálogo.
- Barra de XP en nivel 10 mostraba `xp % 1000`; ahora "NIVEL MÁXIMO".
- Nombres de nivel inconsistentes entre `main.js` y `juego.html`.
- Logro "5 juegos distintos" contaba partidas totales: descripción corregida.
- Los logros no se evaluaban para invitados.
- Tiempo jugado al salir: `beforeunload` + promesa async no es confiable; ahora `pagehide` / `visibilitychange`.
- Emulador: los `<script>` insertados con `innerHTML` nunca se ejecutan; ahora se crean con `createElement`.
- Foto de perfil: errores de `FileReader`/`Image` sin manejar, sin límite de tamaño.
- `game-015`: tags duplicados y raros.
- `limpiar()` no borraba `users/{uid}`.

### Pendiente / no tocado
- **Reglas de seguridad de Firebase** (sin publicar): hoy cualquier usuario podría escribir su propio `xp`/`monedas`. La validación del cliente no alcanza; hay que publicarlas.
- `assets/og-image.png` no existe (la referencian `og:image` en `index.html`).
- `pages/gartic/` es una carpeta huérfana (el catálogo usa `pages/gartic-phone/`).
- Impostor Online y Gartic Phone no tienen thumbnail.
- 8 Ball y Ajedrez usan `window.parent.Auth`, que no existe en el portal (los uid de sala caen a `anon_*`).

---
Build acumulativo. Mantiene la estructura original del portal (login, Firebase, perfil, tienda, social, impostor, gartic). Todas las mejoras son aditivas o fixes puntuales.

---

## 🐛 Bugs críticos arreglados en V3

### XP no se acreditaba (`storage.js`)
**Problema reportado**: tenías 420 XP, ganabas 120, y volvías a 420. El XP no subía.

**Causa**: race condition entre `sumarXP()` y `registrarVisita()`. La primera escribía a Firestore en background sin `await`, y `registrarVisita` leía Firestore fresh ignorando la caché — se llevaba el valor viejo y al hacer su propio `setUsuario(u)` pisaba el XP recién sumado.

**Fix**:
- `registrarVisita`, `sumarTiempoJugado` y `desbloquearLogro` ahora usan `_getCachedUser()` en vez de `getUsuario()`
- `sumarXP` y `sumarMonedas` ahora hacen `await setUsuario(u)` para garantizar persistencia antes de devolver

### 8 Ball Pool: bola embolsada no se contaba en pantalla
**Problema reportado**: embolsabas la violeta (rayada) con la mesa abierta, no aparecía tachada en el rack lateral, después tirabas la 8 pensando que terminaste tu color, perdías por meterla antes de tiempo.

**Causa**: la función `updateRack()` decidía qué bolas mostrar según `pType[curP]`. Cuando la mesa estaba abierta (`pType=-1`), por defecto mostraba SÓLIDAS (1-7) en el lado del jugador. Si embolsabas una rayada, la 12 sí entraba a `potted[]` pero el rack no la mostraba porque no existe en la lista de sólidas.

**Fix**: con mesa abierta, ahora ambos lados muestran TODAS las bolas (1-15 sin la 8). Cualquier bola embolsada se ve correctamente tachada hasta que se asigne el color.

### `endless-runner.mp4` 404 + duplicados en "Jugados recientemente" (V2)
- Quitados los `preview_video` que apuntaban a archivos inexistentes
- `registrarVisita` ahora hace dedup del historial antes de insertar al frente

---

## 🌐 Sistema social mejorado

### Presencia con juego activo
Tus amigos ven en tiempo real **a qué juego estás jugando**, no solo si estás online.

- `Social.setJugando(juegoNombre, juegoId, roomId)` — actualiza tu estado de presencia con el juego actual
- `Social.clearJugando()` — limpia el estado al salir
- `juego.html` llama automáticamente a `setJugando` al cargar un juego, y a `clearJugando` al salir
- En la página social, los amigos en juego salen primero en la lista, con un badge "Jugando a Snake"
- Si el amigo está en una **sala con código** (8 Ball Pool, Ajedrez), aparece un botón **▶ UNIRSE** que abre directamente el juego con el `?room=` correspondiente

### Notificaciones globales (toast en cualquier página)
Antes solo te enterabas de mensajes/invitaciones/solicitudes si entrabas a /social. Ahora:

- En cualquier página del portal (index, perfil, ranking, tienda, etc.) aparece un **toast clickeable** arriba a la derecha cuando:
  - Te llega una solicitud de amistad (te lleva a /social al click)
  - Te invitan a un juego (te lleva directo al juego con `?room=` si corresponde)
  - Recibís un mensaje de chat (te lleva a /social → tab Chat)
- Estilo glassmorphism con backdrop-blur, animación de slide
- Auto-dismiss en 6 segundos
- Solo se disparan los **mensajes nuevos** posteriores a la carga de página, no los acumulados

### Bug aceptarInvitacion (V2)
- Antes el botón "Unirse" desde una invitación NO pasaba el `roomId`, solo el `juegoId`. Ahora pasa ambos.

---

## ♟️ Ajedrez completamente rediseñado (V2 — sigue en V3)

3 dificultades de IA con minimax + alpha-beta:
- 🐣 Novato (~ELO 800)
- ⚔ Intermedio (~ELO 1400)
- 🏆 Experto (~ELO 1900)

Sistema ELO del jugador persistido en localStorage. Modo online 1v1 con código de sala de 6 chars (compartible por link). Historial de movimientos, captura visible, sonidos por acción, casilla del último movimiento resaltada, jaque animado.

---

## 🎱 8 Ball Pool con modo online 1v1 (V2)

Billar 8 Ball completo con física realista, efecto, timer 30s/turno y 3 modos:
- VS CPU (3 niveles de IA)
- Crear sala online (código de 6 chars + link)
- Unirse con código

Auto-join por URL, host autoritativo, snapshots ~9 Hz durante animación, sincronización de estado al final del turno.

---

## 🎨 Gráficos mejorados

### Snake (`juego-local-1.html`)
- Fondo con nebula gradient radial
- Estrellas parallax centelleantes
- Partículas mejoradas al comer (con glow, mucho más vistosas)
- Sparkles ascendentes desde la manzana (humo amarillo)
- Halo pulsante alrededor de la comida
- Burst de partículas rojas + amarillas al comer
- **Shake de cámara** al morir
- Bonus (manzana mágica) genera burst doble (10 amarillas + 10 rojas)

### Adrián Come (`juego-local-10.html`)
- Cielo con gradiente más rico (violeta de fondo)
- **Luna con halo y cráteres** (antes no estaba)
- **Nubes parallax** que cruzan el cielo lentamente
- **Edificios parallax en 2 capas** (lejana y media) con ventanas iluminadas pseudo-aleatorias
- Línea del suelo con **glow naranja**
- Líneas de pista **animadas** (se mueven con la velocidad)
- **Speed lines** horizontales cuando te movés (efecto de velocidad)

### Endless Runner (`juego-local-5.html`)
- **Capa adicional de edificios lejanos** (parallax lento)
- **Scroll infinito** de la ciudad: los edificios ya no están fijos, se mueven con la velocidad del juego (efecto real de correr)
- Mantiene los edificios principales con luces, antenas con luz roja parpadeante y nubes

---

## 🎮 Resto de mejoras (V2)

### Bugs críticos arreglados
- Piano Tiles — loop infinito que colgaba la pestaña
- Bubble Shooter — `level=undefined` hacía crash
- Typing Speed — id HTML duplicado + texto corto cortaba el juego

### Bugs menores arreglados
- 15 Puzzle — best por tamaño de grilla
- Ahorcado — palabras con tildes + match acento-insensible
- Color Flood — reset a nivel 1 al perder

### Juegos rediseñados
- Memory Match — 3 dificultades, flip 3D, sonidos, combo, bests persistidos
- Breakout Neon — 5 power-ups, ladrillos con HP, patrones por nivel, partículas
- Maze Runner — DFS iterativo, pista BFS (tecla H), trail, partículas

---

## 🔐 Reglas de Firebase

Para que funcione el portal completo, configurar en **Firebase Console**:

**Firestore → Reglas** (las tuyas que pegaste están perfectas, no las cambies):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /usuarios/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; }
    match /users/{uid} { allow read: if request.auth != null; allow write: if request.auth != null && request.auth.uid == uid; }
    match /ranking/{uid} { allow read: if true; allow write: if request.auth != null && request.auth.uid == uid; }
    match /visitas/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; }
    match /friends/{uid}/list/{friendUid} { allow read: if request.auth != null && request.auth.uid == uid; allow write: if request.auth != null; }
    match /friendRequests/{uid}/{direction}/{fromUid} { allow read: if request.auth != null && request.auth.uid == uid; allow write: if request.auth != null; }
    match /chats/{chatId} {
      allow read, write: if request.auth != null && request.auth.uid in resource.data.participants;
      allow create: if request.auth != null;
      match /messages/{msgId} { allow read, write: if request.auth != null; }
    }
    match /gameInvites/{uid}/pending/{inviteId} { allow read: if request.auth != null && request.auth.uid == uid; allow write: if request.auth != null; }
  }
}
```

**Realtime Database → Reglas**:
```json
{
  "rules": {
    "gameRooms":  { "$room": { ".read": true, ".write": true } },
    "chessRooms": { "$room": { ".read": true, ".write": true } },
    "presence":   { "$uid":  { ".read": true, ".write": "auth != null && auth.uid == $uid" } }
  }
}
```

---

## 🔜 Próximas etapas pendientes

1. ~~Ajedrez multi + ELO + bots~~ ✅
2. ~~Gráficos Snake/Adrián/Endless~~ ✅ (parcial — todavía hay margen para mejorar Snake con más detalle)
3. ~~Sistema social (presencia en juego, notificaciones globales)~~ ✅
4. **Gartic mejorado considerablemente** — pendiente
5. **Impostor mejorado** — pendiente
6. **Tienda + personalización** — pendiente

