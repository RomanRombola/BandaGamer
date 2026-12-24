# Plan: economía y Ranked en el servidor (propuesta, sin implementar)

## El problema
Hoy el celular del jugador decide si ganó, cuántas VicioCoins suma y cuál es su Elo. Alguien con conocimientos puede escribir en su propia
cuenta el número que quiera. Las reglas de Firebase pueden limitar, pero no saben si una partida se jugó de verdad.

Mientras tanto (V26.2): si los dos jugadores dicen que ganaron, no se paga ni se mueve el Elo. Eso frena errores y la trampa más simple, no a
alguien que edite su cuenta directamente.

## Qué pasaría al servidor (Cloud Functions)
| Etapa | Qué hace | Qué resuelve |
|---|---|---|
| 1. Cierre de partida | `cerrarPartida(sala)`: lee `/rooms/{id}`, compara los `fin` de todos y paga monedas, XP y Elo. Las reglas dejan de permitir que el celular escriba `monedas`, `xp`, `ranked` e `items` | Elo y premios inventados en Online |
| 2. Compras y premios diarios | `comprar`, `reclamarMision`, `bonusDiario`, y Solo/Local con topes por día y tiempo mínimo de partida | Monedas y compras inventadas |
| 3. Emparejamiento | `buscarPartida`: el servidor arma la sala y sienta a los jugadores. `/avMatch` se cierra a los clientes. Permite emparejar por Elo | Colas saboteadas, esperas raras |
| 4. Validar jugadas | El servidor rehace la partida con las jugadas guardadas en `ev` (Cuatro en Línea, Damas, Ajedrez, Ludo) y decide el ganador | Mentir el resultado |
| 5. Cartas ocultas | Ocho Loco: el servidor reparte y guarda el mazo; cada uno recibe solo su mano | Hoy la mano de los rivales no se ve en pantalla, pero viaja al celular y se puede leer con herramientas de programador |

Los juegos por puntaje (2048, Bullet Hell, etc.) no se pueden validar del todo sin repetir la partida: ahí van topes razonables por minuto y revisión de casos raros.
Los invitados (sin Google) siguen guardando en su celular; al entrar con Google se migraría con un tope.

## Costos
Requiere pasar el proyecto al plan **Blaze** (pago por uso, con tarjeta).

- Cloud Run (donde corren las funciones), por mes: gratis 2 millones de pedidos, 180.000 vCPU-segundo y 360.000 GiB-segundo. Después, USD 0,40 por millón de pedidos
  y USD 0,000024 por vCPU-segundo ([precios de Cloud Run](https://cloud.google.com/run/pricing), región us-central1).
- Firestore: gratis 50.000 lecturas y 20.000 escrituras por día. Realtime Database: gratis 1 GB guardado y 10 GB bajados por mes ([precios de Firebase](https://firebase.google.com/pricing);
  datos tomados de un buscador, hay que confirmarlos en la página antes de decidir).

Estimación de las etapas 1 a 3, suponiendo 6 llamadas por partida de 0,2 s con 1 vCPU:

| Partidas online por mes | Pedidos | Costo aproximado de funciones |
|---|---|---|
| 10.000 | 60.000 | USD 0 |
| 100.000 | 600.000 | USD 0 (dentro de lo gratis) |
| 1.000.000 | 6.000.000 | USD 26 |

No incluye tráfico de Realtime Database, Firestore por encima de lo gratis ni unos centavos por guardar cada versión publicada. Las etapas 4 y 5 suman llamadas:
la 5 necesita una por jugada (unas 80 por partida de Ocho Loco).

**Cuidado:** Blaze no tiene un tope de gasto automático. Antes de activarlo: alerta de presupuesto (por ejemplo USD 5), máximo de instancias por función y App Check para que solo llame la app.

## Orden recomendado
Etapas 1 y 2 juntas, antes de Play Store o de vender algo con plata real. La 3 después; la 4 y la 5 cuando haya jugadores compitiendo en serio.

## Lo que hay que decidir
1. Si se activa Blaze y con qué alerta de gasto.
2. Si los saldos actuales se conservan tal cual (recomendado) o con un tope al migrar.
