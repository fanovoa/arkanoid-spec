# SPEC 01 — MVP jugable de Arkanoid

> **Status:** Implementado
> **Depends on:** ninguna (reutiliza `assets/spritesheet.js` ya existente)
> **Date:** 2026-12-03
> **Objective:** Un Arkanoid jugable en un único nivel (10×6 bloques, 3 vidas, overlay de victoria o game over) sobre un canvas de 800×600, controlado con ratón y teclado.

## Alcance

**Dentro:**

- `index.html` en la raíz con un `<canvas>` de 800×600.
- Un único nivel: 6 filas × 10 columnas de bloques, una fila por color.
- Pala controlada simultáneamente con ratón y teclado.
- Pelota que arranca pegada a la pala y se lanza con clic o Espacio.
- Rebote simple (especular) con paredes, techo, bloques y pala.
- Los bloques se rompen de un golpe y desaparecen sin animación.
- 3 vidas, mostradas en el canvas.
- Overlay de **victoria** (0 bloques) y de **game over** (0 vidas), con reinicio por clic o Espacio.

**Fuera de alcance (para specs futuras):**

- Sonido (`ball-bounce.mp3` y `break-sound.mp3` quedan sin usar).
- Animación de explosión (`EXPLOSION_FRAMES` queda sin usar).
- Puntuación y récord.
- Bloque gris (resistente o indestructible).
- Varios niveles.
- Rebote con ángulo según el punto de impacto en la pala.
- Power-ups, pausa, menú y versión móvil.

## Modelo de datos

La funcionalidad introduce estas estructuras nuevas en `game.js`. Los valores son constantes ajustables al inicio del archivo.

```js
const W = 800, H = 600;                    // canvas, origen arriba-izquierda
const COLS = 10, ROWS = 6;
const COLORS = ['red', 'yellow', 'cyan', 'magenta', 'hotpink', 'green']; // fila 0..5
const BLOCK = { w: 76, h: 24, cellW: 80, cellH: 28, top: 60 }; // celda de 80 px, bloque centrado
const PADDLE = { w: 128, h: 16, y: 560, speed: 600 };          // px/s
const BALL = { size: 16, speed: 400 };                          // px/s

const state = {
  mode: 'ready',        // 'ready' | 'playing' | 'won' | 'lost'
  lives: 3,
  paddleX: 0,           // borde izquierdo de la pala
  ball: { x: 0, y: 0, vx: 0, vy: 0 },
  blocks: [],           // { x, y, color, alive }
};
```

Convenciones:

- Coordenadas en píxeles del canvas. Velocidades en px/s, con `dt` en segundos limitado a 0.05.
- En el estado `ready` la pelota se dibuja centrada sobre la pala y sigue su movimiento.
- Se reutilizan `loadSpritesheet`, `drawSprite` y `SPRITES` sin modificarlos.

## Plan de implementación

1. Crear `index.html` con el canvas de 800×600, estilos mínimos `style.css` y los scripts `assets/spritesheet.js` y `game.js`. Crear `game.js` que, al cargar el spritesheet, dibuje el fondo. Prueba: abrir con servidor estático y ver el canvas sin errores en consola.
2. Dibujar la cuadrícula de 6×10 bloques con sus colores, la pala y la pelota pegada a la pala (estado `ready`).
3. Añadir el bucle `requestAnimationFrame` y el movimiento de la pala: ratón (la pala sigue a `mousemove`) y teclado (flechas y A/D), limitada a los bordes del canvas.
4. Lanzar la pelota con clic o Espacio (ángulo inicial hacia arriba, dirección horizontal aleatoria) y rebotarla en paredes y techo.
5. Rebote especular en la pala y en los bloques. Al golpear un bloque, `alive = false` y la pelota invierte el eje de menor penetración.
6. Pérdida de pelota: al salir por abajo se resta una vida. Si quedan vidas, la pelota vuelve a la pala (`ready`); si no, pasa a `lost`. Mostrar las vidas en el canvas.
7. Overlay de victoria y de game over sobre el canvas. Clic o Espacio reinicia la partida (3 vidas, bloques restaurados, estado `ready`).

## Criterios de aceptación

- [x] Al abrir `index.html` desde un servidor estático no hay errores en la consola.
- [x] El canvas mide exactamente 800×600 px.
- [x] Se ven 60 bloques (6 filas × 10 columnas), con un color distinto por fila en el orden rojo, amarillo, cian, magenta, hotpink, verde.
- [x] Mover el ratón sobre el canvas mueve la pala, y las flechas ← → (y A/D) también.
- [x] La pala nunca sale del canvas por ningún lado.
- [x] La pelota arranca pegada a la pala y la sigue hasta lanzarla con clic o Espacio.
- [x] La pelota rebota en paredes laterales, techo, pala y bloques con ángulo especular.
- [x] Un bloque golpeado desaparece al instante, sin animación, y solo se rompe un bloque por golpe.
- [x] Al caer la pelota por abajo se resta exactamente una vida y la pelota vuelve a la pala.
- [x] Las vidas restantes están visibles en el canvas en todo momento.
- [x] Al romper los 60 bloques aparece el overlay de victoria.
- [x] Al perder la tercera vida aparece el overlay de game over.
- [x] Con un overlay visible, clic o Espacio reinicia la partida con 3 vidas y 60 bloques.
- [x] No se reproduce ningún sonido, no hay animación de explosión y no hay puntuación.

## Decisiones

- **Sí:** 800×600 con 10 columnas × 6 filas. Lo definió el usuario.
- **Sí:** bloques escalados a 76×24 dentro de celdas de 80×28. El sprite original es de 32×16, y a escala 1:1 la cuadrícula solo ocuparía 320 px de ancho. Los valores son constantes fáciles de ajustar.
- **Sí:** pala dibujada a 128×16 en lugar de los 162×14 del sprite. Es más proporcionada con el canvas de 800 px. Es ajustable.
- **Sí:** ratón y teclado a la vez. Sin selector de modo.
- **Sí:** rebote especular simple. Lo pidió el usuario por su física predecible. **No:** ángulo según el punto de impacto en la pala, que se deja para otra spec.
- **Sí:** la pelota vuelve a la pala tras perder una vida. Con 0 vidas se muestra game over (interpretación de la respuesta del usuario sobre la pelota perdida).
- **Sí:** reinicio con clic o Espacio desde los overlays, coherente con el lanzamiento. El usuario no lo especificó de forma explícita.
- **Sí:** un único nivel, los 6 colores, todos de un golpe. **No:** gris, que queda para una spec futura.
- **No:** sonido, explosión ni puntuación. El usuario los excluyó expresamente del MVP.
- **No:** dependencias, módulos ES ni bundler. Se mantiene la convención del proyecto: scripts clásicos y `index.html` en la raíz.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| La pelota atraviesa bloques o la pala a velocidad alta | Velocidad moderada (400 px/s) y `dt` limitado a 0.05 s, así que el desplazamiento por frame (≤ 20 px) es menor que el alto de un bloque. |
| El PNG no carga desde `file://` | Usar un servidor estático, como indica el `CLAUDE.md`. |
| Ángulos casi horizontales que alargan la partida | Ángulo inicial fijo de lanzamiento, desde la vertical y hacia un lado aleatorio. |

## Lo que **no** está en esta spec

- Sonido.
- Explosiones.
- Puntuación y récord.
- Bloque gris.
- Varios niveles.
- Power-ups, pausa y menú.
- Ángulo de rebote variable según la pala.

Cada uno de estos puntos, si se aborda, va en su propia spec.
