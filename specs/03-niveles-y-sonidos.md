# SPEC 03 — Niveles y sonidos

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02
> **Date:** 2026-12-17
> **Objective:** Añadir 5 niveles con patrones fijos y velocidad de pelota creciente, y reproducir los sonidos de rebote y de rotura de bloque con silencio en la tecla M.

## Alcance

**Dentro:**

- Archivo nuevo `levels.js` con 5 niveles definidos como patrones fijos de 10 columnas (ver Modelo de datos).
- La partida empieza en el nivel 1 y avanza al romper todos los bloques del nivel.
- Al superar un nivel que no es el último aparece un overlay "NIVEL SUPERADO"; clic o Espacio pasa al siguiente. Las vidas restantes se mantienen y la pelota vuelve a la pala (`ready`).
- Al superar el nivel 5 aparece el overlay de victoria de la spec 01. Clic o Espacio reinicia desde el nivel 1.
- Al perder la última vida aparece el overlay de game over. Clic o Espacio reinicia desde el nivel 1 con 3 vidas.
- La velocidad de la pelota sube 25 px/s por nivel: 400, 425, 450, 475, 500.
- El nivel actual se muestra en el canvas (`NIVEL n/5`).
- Sonido de rebote (`assets/sounds/ball-bounce.mp3`) al rebotar la pelota en pared lateral, techo o pala.
- Sonido de rotura (`assets/sounds/break-sound.mp3`) al romperse un bloque. Un golpe a bloque reproduce solo este sonido.
- Los sonidos pueden solaparse (varios rebotes seguidos no se cortan entre sí).
- La tecla M silencia y reactiva todos los sonidos. Un indicador en el canvas muestra el estado de silencio.

**Fuera de alcance (para specs futuras):**

- Sonidos para otros eventos (nivel superado, perder vida, game over, victoria): no hay assets para ellos.
- Persistir el silencio entre sesiones (`localStorage`).
- Control de volumen.
- Música de fondo.
- Bloque gris (resistente o indestructible) y cualquier bloque de varios golpes.
- Puntuación y récord.
- Selector de nivel, menú y guardado de progreso.
- Power-ups, pausa y versión móvil.
- Ángulo de rebote variable según el punto de impacto en la pala.

## Modelo de datos

Archivo nuevo `levels.js`, script clásico que expone `LEVELS` como global. Cada nivel es un nombre y una lista de filas de exactamente 10 caracteres. Cada carácter es una celda: una letra de color o `.` para vacío.

```js
// levels.js
// r=red, y=yellow, c=cyan, m=magenta, h=hotpink, g=green, .=vacío
const LEVELS = [
  { name: 'Filas', rows: [
    'rrrrrrrrrr', 'yyyyyyyyyy', 'cccccccccc',
    'mmmmmmmmmm', 'hhhhhhhhhh', 'gggggggggg',
  ] },                                            // 60 bloques
  { name: 'Damero', rows: [
    'r.r.r.r.r.', '.y.y.y.y.y', 'c.c.c.c.c.',
    '.m.m.m.m.m', 'h.h.h.h.h.', '.g.g.g.g.g',
  ] },                                            // 30 bloques
  { name: 'Pirámide', rows: [
    '....rr....', '...yyyy...', '..cccccc..',
    '.mmmmmmmm.', 'hhhhhhhhhh', 'gggggggggg',
  ] },                                            // 40 bloques
  { name: 'Rombo', rows: [
    '....rr....', '...yyyy...', '..cccccc..', '.mmmmmmmm.',
    '..hhhhhh..', '...gggg...', '....rr....',
  ] },                                            // 32 bloques
  { name: 'Muro', rows: [
    'rrrrrrrrrr', 'yyyyyyyyyy', 'cccccccccc', 'mmmmmmmmmm',
    'hhhhhhhhhh', 'gggggggggg', 'rrrrrrrrrr', 'yyyyyyyyyy',
  ] },                                            // 80 bloques
];
```

Cambios en `game.js`:

```js
// Sustituyen a COLORS y ROWS (ya no hay un número fijo de filas)
const COLOR_OF = { r: 'red', y: 'yellow', c: 'cyan', m: 'magenta', h: 'hotpink', g: 'green' };
const BALL = { size: 16, speed: 400, speedStep: 25 }; // speed = velocidad del nivel 1

const state = {
  mode: 'ready',   // 'ready' | 'playing' | 'levelup' | 'won' | 'lost'   ('levelup' es nuevo)
  level: 0,        // índice en LEVELS (0..4); se muestra como level + 1
  muted: false,    // se alterna con la tecla M; no se persiste
  // ...el resto (lives, paddleX, ball, blocks) no cambia
};

const audioCtx = new AudioContext();
const SOUNDS = {};   // name ('bounce' | 'break') -> AudioBuffer, decodificado al cargar
const POOLS = {};    // respaldo si fetch/decodificación falla: name -> { els: Audio[4], i }
```

Convenciones:

- Velocidad de la pelota del nivel actual: `BALL.speed + state.level * BALL.speedStep`.
- Un bloque se genera por cada carácter distinto de `.`, con la misma geometría que hoy (celda de 80×28, `BLOCK.top` = 60).
- Los bloques mantienen la forma `{ x, y, color, alive, explode }` de la spec 02.
- Al cargar, cada mp3 se descarga con `fetch` y se decodifica una sola vez con `audioCtx.decodeAudioData` a `SOUNDS[name]`.
- `play(name)` crea un `AudioBufferSourceNode` por reproducción, lo que da latencia mínima y permite solapes. Si `state.muted` es `true`, no se reproduce nada.
- Si `fetch` o la decodificación fallan (por ejemplo con `file://`), se escribe un `console.warn` y se usa `POOLS[name]`: 4 elementos `<audio>` precargados que se reparten en círculo con `currentTime = 0`.
- `audioCtx.resume()` se llama en `launch()` al lanzar la pelota, porque el navegador exige un gesto del usuario.
- `assets/spritesheet.js` y los mp3 no se modifican.

## Plan de implementación

1. Crear `levels.js` con `LEVELS` y cargarlo en `index.html` antes de `game.js`. En `game.js` sustituir `COLORS` y `ROWS` por `COLOR_OF`, añadir `state.level = 0` y hacer que `initBlocks()` genere los bloques desde `LEVELS[state.level].rows`. Prueba: el juego se ve y se comporta igual que en la spec 02 (nivel 1 = 60 bloques en 6 filas).
2. Dibujar `NIVEL n/5` en la esquina superior derecha del canvas. Prueba: se ve "NIVEL 1/5" y no tapa los bloques.
3. Aplicar la velocidad por nivel: `launch()` usa `BALL.speed + state.level * BALL.speedStep`. Añadir `speedStep` a `BALL`. Prueba: en el nivel 1 la pelota va a 400 px/s, igual que antes.
4. Añadir el modo `levelup`. Al quedar 0 bloques vivos, pasar a `levelup` si `state.level < LEVELS.length - 1`, o a `won` si es el último. Dibujar el overlay "NIVEL SUPERADO / Clic o Espacio para continuar". En `launch()`, desde `levelup` hacer `state.level++`, `initBlocks()`, `state.mode = 'ready'` y `stickBall()` sin tocar `state.lives`. `restart()` pone además `state.level = 0`. Prueba: superar el nivel 1 muestra el overlay y continuar carga el nivel 2 con las mismas vidas y la pelota a 425 px/s.
5. Añadir `audioCtx`, `SOUNDS`, `POOLS` y la función `play(name)`, y llamar a `audioCtx.resume()` en `launch()`. Llamarla con `'bounce'` en los rebotes de pared lateral, techo y pala, y con `'break'` en el golpe a bloque. Prueba: se oye un rebote en pared/techo/pala y solo el sonido de rotura al golpear un bloque.
6. Añadir la tecla M en el `keydown` existente para alternar `state.muted` y dibujar el indicador de silencio en el canvas (texto `SILENCIADO` bajo `NIVEL n/5` mientras `muted` sea `true`). Prueba: con M no suena nada y el indicador aparece; con M otra vez suena de nuevo y el indicador desaparece.

## Criterios de aceptación

- [ ] Al abrir `index.html` desde un servidor estático no hay errores en la consola.
- [ ] `levels.js` define exactamente 5 niveles y cada fila de cada nivel tiene exactamente 10 caracteres.
- [ ] La partida empieza en el nivel 1 y el canvas muestra `NIVEL 1/5`.
- [ ] Cada nivel muestra tantos bloques como caracteres distintos de `.` tiene su patrón: 60, 30, 40, 32 y 80.
- [ ] Cada bloque usa el color de la letra de su celda (`r`, `y`, `c`, `m`, `h`, `g`).
- [ ] Al romper todos los bloques de un nivel que no es el 5 aparece el overlay "NIVEL SUPERADO" con la indicación de continuar.
- [ ] Con ese overlay, clic o Espacio carga el nivel siguiente, mantiene las vidas restantes y deja la pelota pegada a la pala en `ready`.
- [ ] Las explosiones en curso al superar un nivel no aparecen en el nivel siguiente.
- [ ] La velocidad de la pelota es 400, 425, 450, 475 y 500 px/s en los niveles 1 a 5.
- [ ] Al romper los bloques del nivel 5 aparece el overlay de victoria (no el de nivel superado).
- [ ] Con el overlay de victoria o de game over, clic o Espacio reinicia en el nivel 1, con 3 vidas y 60 bloques.
- [ ] Perder la pelota resta una vida sin cambiar de nivel ni regenerar los bloques.
- [ ] La pelota nunca atraviesa un bloque ni la pala a 500 px/s con `dt` de 0.05 s.
- [ ] Un rebote en pared lateral, techo o pala reproduce `ball-bounce.mp3` y no `break-sound.mp3`.
- [ ] Un golpe a bloque reproduce `break-sound.mp3` y no `ball-bounce.mp3`.
- [ ] Dos sonidos disparados con menos de la duración del mp3 de diferencia suenan a la vez, sin cortarse.
- [ ] Pulsar M silencia todos los sonidos y muestra `SILENCIADO` en el canvas; pulsarla otra vez los reactiva y quita el texto.
- [ ] Recargar la página deja los sonidos activados.
- [ ] No hay puntuación, bloque gris ni sonidos para eventos distintos de rebote y rotura.

## Decisiones

- **Sí:** una sola spec para niveles y sonidos. Decisión del usuario, aunque son independientes y se propuso dividirlas. El plan los separa en pasos (1–4 niveles, 5–6 sonidos), así que cada bloque se puede revisar por separado.
- **Sí:** 5 niveles con patrones fijos en `levels.js`. Decisión del usuario. Fijos son fáciles de ajustar y de verificar. **No:** niveles generados por código, que serían más difíciles de comprobar.
- **Sí:** patrones como cadenas de 10 caracteres. Se leen de un vistazo, se editan sin tocar lógica y su validez (10 columnas) es comprobable.
- **Sí:** los diseños de los niveles (Filas, Damero, Pirámide, Rombo, Muro) los propuso Claude y el usuario no los eligió. El nivel 1 reproduce la cuadrícula de las specs 01 y 02. Son datos y se pueden cambiar sin afectar al resto.
- **Sí:** overlay "NIVEL SUPERADO" con clic o Espacio. Decisión del usuario. Es coherente con los overlays existentes. **No:** paso automático al siguiente nivel.
- **Sí:** las vidas se mantienen entre niveles, y game over y victoria reinician desde el nivel 1 con 3 vidas. Interpretación de Claude; el usuario no lo especificó de forma explícita.
- **Sí:** velocidad +25 px/s por nivel (400 a 500). Decisión del usuario. Con `dt` máximo de 0.05 s el desplazamiento por frame es 25 px como máximo, menos que la celda de 28 px. **No:** +40 o +50 px/s, que rozan o superan ese límite y podrían atravesar bloques.
- **No:** bloque gris resistente en niveles avanzados. Es una funcionalidad grande y merece su propia spec.
- **Sí:** un golpe a bloque suena solo como rotura. Decisión del usuario. Dos sonidos simultáneos ensuciarían el audio.
- **Sí:** Web Audio API (`decodeAudioData` + `createBufferSource`) para los sonidos. Se cambió durante la implementación: el primer enfoque (`cloneNode().play()`) creaba un `<audio>` nuevo en cada rebote y el sonido llegaba con retardo perceptible respecto al contacto. Con el buffer ya decodificado el sonido es inmediato y se solapa sin cortar el anterior.
- **Sí:** respaldo con 4 elementos `<audio>` precargados por sonido cuando Web Audio no puede cargar los mp3 (típicamente `file://`). Con más latencia, pero el juego no queda mudo. **No:** `.catch` silencioso: el fallo se avisa con `console.warn`.
- **No:** `new Audio` + `cloneNode()` como mecanismo principal, por el retardo descrito.
- **Sí:** el sonido de rebote suena solo en pared, techo y pala, que son los rebotes que el usuario indicó.
- **No:** sonidos para nivel superado, vida perdida, game over o victoria. Decisión del usuario: solo existen los dos mp3 y reutilizarlos mezclaría significados.
- **Sí:** tecla M sin persistencia. Decisión del usuario. **No:** `localStorage`, para no añadir una clave ni manejar su ausencia.
- **Sí:** indicador `SILENCIADO` en el canvas. Interpretación de Claude para que el estado de M sea visible; el usuario no lo especificó de forma explícita.
- **No:** dependencias, módulos ES ni bundler. Se mantiene la convención del proyecto: scripts clásicos y `index.html` en la raíz.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El navegador bloquea el audio hasta que haya un gesto del usuario | `launch()` llama a `audioCtx.resume()`, y el primer sonido llega tras ese clic o Espacio. En el respaldo `<audio>` se ignora el rechazo de `play()` para que nunca rompa el bucle. |
| `fetch` de los mp3 falla con `file://` y el juego queda mudo | Respaldo con `POOLS` de `<audio>` y `console.warn`. Para la mejor latencia se recomienda un servidor estático. |
| Silencio al inicio de los mp3 que se perciba como retardo | No se corrige por código. Si ocurre, hay que recortar el archivo; es un cambio de assets fuera de esta spec. |
| Un patrón con una fila de longitud distinta de 10 genera bloques fuera del canvas | Criterio de aceptación que comprueba las 10 columnas de cada fila. |
| La pelota atraviesa bloques a 500 px/s si el `dt` es grande | `dt` limitado a 0.05 s: 25 px máximo por frame, menor que la celda de 28 px. |
| El nivel 5 (80 bloques, ocho filas) deja menos espacio libre sobre la pala | Las 8 filas acaban en y = 284, lejos de la pala (y = 560). |

## Lo que **no** está en esta spec

- Sonidos para nivel superado, vida perdida, game over y victoria.
- Persistencia del silencio, control de volumen y música de fondo.
- Bloque gris y bloques de varios golpes.
- Puntuación y récord.
- Selector de nivel, menú y guardado de progreso.
- Power-ups y pausa.
- Ángulo de rebote variable según la pala.

Cada uno de estos puntos, si se aborda, va en su propia spec.
