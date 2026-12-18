# SPEC 04 — Pausa con selector de nivel y ajustes visuales

> **Status:** Implementado
> **Depends on:** SPEC 01, SPEC 02, SPEC 03
> **Date:** 2026-12-17
> **Objective:** Poder pausar con la tecla P y elegir nivel desde el menú de pausa, con los bloques centrados dejando pasillo lateral y una pala más estrecha.

## Alcance

**Dentro:**

- La tecla P pausa el juego en los modos `ready` y `playing`, y lo reanuda si ya está en pausa.
- Mientras está en pausa, el juego se congela: ni la pelota, ni la pala, ni las explosiones, ni el teclado de la pala avanzan.
- El menú de pausa se dibuja sobre el canvas con el título `PAUSA` y 6 opciones: un botón `Continuar` arriba y, debajo, 5 casillas de nivel en una fila horizontal (`1` a `5`, con el nombre del nivel).
- Diseño retro: fuente monoespaciada en negrita, bordes rectos de 4 px sin redondeo, título con sombra desplazada, una casilla por color de bloque y la opción resaltada rellena con su color (texto negro).
- Navegación con flechas y Enter, o con el ratón (pasar sobre una opción la resalta y un clic la activa). Izquierda/derecha mueven entre casillas de nivel (con vuelta al extremo), abajo desde `Continuar` baja a la casilla 1 y arriba desde una casilla sube a `Continuar`. P reanuda también desde el menú.
- Elegir `Continuar` reanuda el juego donde estaba.
- Elegir `Nivel n` carga ese nivel con bloques nuevos, conserva las vidas actuales, deja la pelota pegada a la pala en `ready` y cierra el menú. Los 5 niveles están disponibles siempre. Si se elige el nivel en el que ya se estaba, se reinicia.
- Cuadrícula de bloques centrada: celda de 64 px de ancho (antes 80), bloque de 60×24 px (antes 76×24), con 80 px libres a cada lado para que pase la pelota.
- Pala de 96 px de ancho (antes 128).
- La pausa no se puede activar con los overlays `levelup`, `won` o `lost`.

**Fuera de alcance (para specs futuras):**

- Más opciones en el menú (reiniciar partida, silenciar, volumen, controles).
- Bloquear niveles o guardar progreso: todos los niveles son elegibles.
- Cambiar el espacio superior: `BLOCK.top` sigue en 60 px. Decisión del usuario.
- Reducir la velocidad de la pala ni cambiar el ángulo de rebote.
- Cambiar los patrones de `levels.js` o el tamaño del canvas.
- Pausa automática al perder el foco de la pestaña.
- Persistir nada en `localStorage`.

## Modelo de datos

Constantes que cambian en `game.js`:

```js
const BLOCK = { w: 60, h: 24, cellW: 64, cellH: 28, top: 60, left: 80 }; // left es nuevo
const PADDLE = { w: 96, h: 16, y: 560, speed: 600 };                      // w: 128 -> 96
```

Campos nuevos en `state` (no se persisten):

```js
const state = {
  // ...mode, level, muted, lives, paddleX, ball, blocks sin cambios
  paused: false,     // true mientras el menú de pausa está abierto; mode no cambia
  pauseIndex: 0,     // opción resaltada: 0 = Continuar, 1..5 = Nivel 1..5
};
```

Convenciones:

- `paused` es un flag aparte de `mode`: así se reanuda exactamente en el modo en que se pausó (`ready` o `playing`) sin guardar nada más.
- Posición X de un bloque: `BLOCK.left + c * BLOCK.cellW + (BLOCK.cellW - BLOCK.w) / 2`. La cuadrícula ocupa de x = 80 a x = 720.
- Opciones del menú, en `game.js`: `PAUSE_MENU = { contY: 190, contW: 280, contH: 44, tilesY: 290, tileW: 96, tileH: 96, gap: 16 }` y `PAUSE_COLORS` (5 colores, uno por nivel). `pauseRect(i)` devuelve `{x, y, w, h}` de la opción `i` (0 = botón `Continuar`, 1..5 = casilla). Las 5 casillas miden 544 px en total y quedan centradas. La misma función sirve para dibujar y para detectar el clic.
- `assets/spritesheet.js`, `levels.js` y los mp3 no se modifican.

## Plan de implementación

1. Ajustes visuales: añadir `left: 80` a `BLOCK`, poner `cellW: 64` y `w: 60`, usar `BLOCK.left` en la posición X de `initBlocks()`, y poner `PADDLE.w = 96`. Prueba: la cuadrícula queda centrada con 80 px libres a cada lado, la pala es más corta y la pelota sigue pegándose al centro de la pala.
2. Añadir `state.paused` y `state.pauseIndex`. En `keydown`, P alterna `paused` solo si `mode` es `ready` o `playing` (o si ya está en pausa), poniendo `pauseIndex = 0` al abrir. En `update(dt)`, `return` al inicio si `paused`. Prueba: P congela la pelota, las explosiones y la pala; P otra vez continúa igual.
3. Dibujar el menú en `draw()` tras el juego: capa `rgba(0,0,0,0.7)`, título `PAUSA` y las 6 opciones con el diseño retro (botón `Continuar` y fila horizontal de 5 casillas, la resaltada rellena), usando `pauseRect(i)`. Prueba: al pulsar P se ve el menú con `Continuar` resaltado y el juego detenido debajo.
4. Navegación por teclado: con `paused`, ArrowLeft/ArrowRight mueven `pauseIndex` entre las casillas 1..5 con vuelta al extremo, ArrowDown desde `Continuar` pasa a la casilla 1, ArrowUp desde una casilla pasa a `Continuar`, y Enter activa la opción. Añadir `chooseOption(i)`: 0 reanuda; 1..5 llama a `loadLevel(i - 1)`, que pone `state.level`, `initBlocks()`, `mode = 'ready'`, `stickBall()` y `paused = false`. Con `paused`, las flechas no mueven la pala. Prueba: elegir `Nivel 3` carga la pirámide con las mismas vidas y la pelota pegada.
5. Ratón: con `paused`, `mousemove` resalta la opción bajo el cursor sin mover la pala, y `click` llama a `chooseOption` con la opción clicada (un clic fuera de las opciones no hace nada). `launch()` ignora el clic si `paused`. Prueba: clicar `Nivel 5` carga el nivel 5 a 500 px/s al lanzar, y el clic no lanza la pelota.

## Criterios de aceptación

- [ ] Al abrir `index.html` desde un servidor estático no hay errores en la consola.
- [ ] La primera columna de bloques empieza en x = 80 y la última acaba en x = 720: 80 px libres a cada lado.
- [ ] Cada bloque mide 60×24 px y las 10 columnas de cada nivel caben dentro de la cuadrícula.
- [ ] La primera fila de bloques sigue en `BLOCK.top` = 60 px.
- [ ] La pelota puede subir por el pasillo lateral izquierdo y derecho y rebotar en el techo sin tocar bloques.
- [ ] La pala mide 96 px de ancho, no sale del canvas y la pelota se pega a su centro en `ready`.
- [ ] Pulsar P en `playing` muestra el menú `PAUSA` con `Continuar` resaltado.
- [ ] Con el menú abierto la pelota no se mueve, las explosiones en curso no avanzan y la pala no responde a flechas, A/D ni al ratón.
- [ ] Pulsar P otra vez, o elegir `Continuar`, reanuda con la pelota en la misma posición y velocidad.
- [ ] Pulsar P en `ready` abre el menú; al reanudar, la pelota sigue pegada a la pala.
- [ ] P no hace nada con los overlays `NIVEL SUPERADO`, `¡VICTORIA!` o `GAME OVER`.
- [ ] Las 5 casillas de nivel están en una fila horizontal, centradas, bajo el botón `Continuar`, con borde recto y la opción resaltada rellena.
- [ ] Izquierda/derecha mueven entre casillas y dan la vuelta en los extremos; abajo desde `Continuar` va a la casilla 1, arriba desde una casilla va a `Continuar`; Enter activa la opción.
- [ ] Pasar el ratón sobre una opción la resalta y un clic la activa.
- [ ] Elegir `Nivel n` carga el patrón de ese nivel con todos sus bloques intactos, mantiene las vidas, cierra el menú y deja la pelota en `ready`.
- [ ] Elegir el nivel actual lo reinicia con todos sus bloques.
- [ ] Tras elegir un nivel, la pelota lanzada va a `400 + (n - 1) * 25` px/s.
- [ ] El clic en una opción del menú no lanza la pelota.
- [ ] La tecla M sigue funcionando con el menú abierto.
- [ ] Reiniciar tras `GAME OVER` o `¡VICTORIA!` sigue empezando en el nivel 1 con 3 vidas.
- [ ] La pelota nunca atraviesa un bloque ni la pala a 500 px/s con `dt` de 0.05 s.

## Decisiones

- **Sí:** `state.paused` como flag independiente de `mode`. Reanudar no requiere recordar el modo previo y los overlays existentes no cambian.
- **Sí:** celda de 64 px con 10 columnas y margen de 80 px. Decisión del usuario. No obliga a tocar `levels.js`. **No:** celda de 72 px (pasillo de 40 px, demasiado justo) ni pasar a 8 columnas (rediseño de los 5 niveles).
- **Sí:** bloque de 60×24 px (hueco de 4 px, igual que el 76 de la celda de 80). El sprite se escala de 32×16 a 60×24, como ya se escalaba a 76×24.
- **Sí:** `BLOCK.top` se queda en 60 px. Decisión del usuario, aunque pidió "espacio en la parte superior": entre el HUD (hasta y ≈ 36) y la primera fila (y = 62) quedan unos 26 px, y el techo sigue siendo el rebote. Si no basta, se sube `BLOCK.top` en otra spec.
- **Sí:** pala de 96 px. Decisión del usuario (reducción del 25%). **No:** 80 px, que haría el juego mucho más difícil.
- **Sí:** niveles en una fila horizontal con estilo retro (casillas cuadradas, bordes rectos, colores de los bloques). Petición del usuario durante la implementación del paso 3. Sustituye a la lista vertical con `> ` de la versión inicial de esta spec; la navegación pasa a ser bidimensional (izquierda/derecha entre casillas, arriba/abajo entre `Continuar` y la fila).
- **Sí:** menú con teclado y ratón. Decisión del usuario. Enter/flechas son coherentes con el control por teclado y el clic con el resto del juego.
- **Sí:** elegir nivel conserva las vidas. Decisión del usuario; **No:** reiniciar a 3 vidas, que haría de la pausa un atajo de "partida nueva".
- **Sí:** todos los niveles elegibles desde el inicio. Interpretación de Claude: el usuario no pidió bloqueo de niveles y no hay progreso guardado.
- **Sí:** P no actúa en los overlays `levelup`, `won` y `lost`. Interpretación de Claude: ya tienen su propia acción de continuar o reiniciar, y pausar sobre ellos mezclaría menús.
- **Sí:** las explosiones también se congelan en pausa. Es coherente con "el juego se congela" y evita que avancen bajo el menú.
- **No:** pausa por Esc ni por pérdida de foco. Solo se pidió P.
- **No:** dependencias, módulos ES ni bundler. Se mantiene la convención del proyecto.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `last` del bucle acumula tiempo mientras se está en pausa y la pelota salta al reanudar | `update(dt)` sigue llamándose cada frame y solo hace `return` al inicio, así que `dt` no se acumula. El `dt` ya está limitado a 0.05 s. |
| Un clic en una opción lanza también la pelota | `launch()` ignora el clic cuando `paused` es `true`, y `chooseOption` ya deja el modo en `ready` sin lanzar. |
| Bloques de 60×24 hacen el sprite menos nítido | Mismo escalado que ya usaba `drawSprite`; es un cambio de tamaño pequeño (−21%). |
| Las flechas del menú mueven la pala a la vez | Con `paused`, `update` retorna antes de aplicar la dirección de la pala. |
| La pelota queda atrapada en el pasillo lateral entre pared y bloques | El pasillo (80 px) es mucho mayor que la pelota (16 px) y la colisión no cambia. |

## Lo que **no** está en esta spec

- Más opciones en el menú de pausa (reinicio, silencio, volumen).
- Bloqueo de niveles o guardado de progreso.
- Cambio del espacio superior (`BLOCK.top` sigue en 60 px).
- Pausa por Esc o por pérdida de foco.
- Cambios en los patrones de `levels.js`, en el canvas o en la velocidad de la pala.

Cada uno de estos puntos, si se aborda, va en su propia spec.
