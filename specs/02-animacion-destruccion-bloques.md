# SPEC 02 — Animación de destrucción de bloques

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-15
> **Objective:** Al romperse un bloque, reproducir su animación de explosión de 4 frames (150 ms) en lugar de desaparecer al instante.

## Alcance

**Dentro:**

- Al golpear un bloque, se dibuja con `drawFrame` la animación de desintegración que ya trae `assets/spritesheet-breakout.png`, recortada en `EXPLOSION_FRAMES[color]` (4 frames, `sx` 256–352 en la fila del color del bloque), durante `EXPLOSION_DURATION` (150 ms) en la posición y tamaño del bloque.
- El bloque deja de colisionar en el instante del golpe; la animación es solo visual.
- Las animaciones son concurrentes: cada bloque tiene su propio temporizador, se reproducen en paralelo sin interferirse y no hay límite de animaciones simultáneas.
- La animación avanza en todos los modos (`playing`, `ready`, `won`, `lost`), de modo que no se congela al perder la pelota ni al ganar.
- `restart()` descarta las explosiones en curso.

**Fuera de alcance (para specs futuras):**

- Sonido (`break-sound.mp3` y `ball-bounce.mp3` siguen sin usarse).
- Puntuación y récord.
- Bloque gris (resistente o indestructible).
- Partículas, sacudida de pantalla o cualquier efecto dibujado por código: solo se usan los frames del spritesheet.
- Los frames de agrietado del spritesheet (`sx` 64–224), que corresponden a bloques resistentes de varios golpes.
- Retrasar la victoria hasta que termine la última animación.

## Modelo de datos

Se añade un campo a cada bloque de `state.blocks`. No hay estructuras nuevas ni constantes nuevas: se reutilizan `EXPLOSION_FRAMES` y `EXPLOSION_DURATION` de `assets/spritesheet.js`, sin modificarlos.

```js
// state.blocks[i]
{ x, y, color, alive, explode: null }
// explode: null mientras el bloque está intacto;
//          ms transcurridos desde el golpe (0..EXPLOSION_DURATION) durante la animación.
```

Convenciones:

- `alive = false` se pone en el momento del golpe y es lo único que consulta la colisión y la condición de victoria.
- `explode` solo lo consulta el dibujado y el avance de la animación.
- Frame mostrado: `Math.min(3, Math.floor(explode / (EXPLOSION_DURATION / 4)))`.
- Al llegar `explode` a `EXPLOSION_DURATION`, vuelve a `null` y el bloque deja de dibujarse.
- `explode` avanza con `dt` en segundos × 1000, el mismo `dt` limitado a 0.05 del bucle.

## Plan de implementación

1. En `initBlocks()` añadir `explode: null` a cada bloque. En el golpe (`game.js`, bucle de bloques) poner `k.explode = 0` junto a `k.alive = false`. Sin cambio visual todavía. Prueba: el juego se comporta igual que en la spec 01.
2. En `draw()`, tras los bloques vivos, dibujar con `drawFrame` el frame correspondiente de `EXPLOSION_FRAMES[b.color]` para cada bloque con `!b.alive && b.explode !== null`. Prueba: al romper un bloque se ve el primer frame y este se queda fijo.
3. En `update(dt)`, antes de los `return` por modo, avanzar `explode += dt * 1000` en los bloques con explosión activa y ponerlo a `null` al superar `EXPLOSION_DURATION`. Prueba: la animación de 4 frames se reproduce y el bloque desaparece al terminar, también tras ganar o perder la última vida.
4. En `restart()` no hace falta limpiar nada aparte: `initBlocks()` recrea los bloques con `explode: null`. Prueba: reiniciar durante una explosión la descarta.

## Criterios de aceptación

- [x] Al abrir `index.html` desde un servidor estático no hay errores en la consola.
- [x] Un bloque golpeado muestra 4 frames de explosión, en orden, antes de desaparecer.
- [x] La animación completa dura 150 ms (± un frame de pantalla).
- [x] Cada color de bloque usa los frames de su propio color, tomados de `EXPLOSION_FRAMES[color]` y dibujados con `drxwFrame`.
- [x] `game.js` no dibuja ningún efecto de explosión por código (ni partículas ni formas): solo frames del spritesheet.
- [x] La explosión se dibuja con la misma posición y tamaño (76×24) que el bloque.
- [x] La pelota no colisiona con un bloque en explosión, y por golpe se rompe un solo bloque.
- [x] Si se rompen varios bloques en menos de 150 ms, sus animaciones se reproducen a la vez, cada una desde su propio frame 0 y con su propia duración de 150 ms.
- [x] No existe ningún límite ni cola de animaciones: romper un bloque nunca interrumpe, reinicia ni retrasa la explosión de otro.
- [x] Al romper el último bloque el overlay de victoria aparece de inmediato y la explosión termina bajo el overlay.
- [x] Si se pierde una vida durante una explosión, la animación termina con normalidad.
- [x] Reiniciar con clic o Espacio durante una explosión la descarta: reaparecen 60 bloques intactos y no queda ningún frame de explosión en pantalla.
- [x] No se reproduce ningún sonido y no hay puntuación.

## Decisiones

- **Sí:** el bloque deja de colisionar al instante (`alive = false` en el golpe). Mantiene "un bloque por golpe" de la spec 01 y evita dobles golpes.
- **Sí:** campo `explode` en cada bloque, en lugar de una lista separada de explosiones. Los bloques ya están en `state.blocks` y el reinicio los recrea, así que no hay nada extra que limpiar.
- **Sí:** el tiempo de la animación se acumula con `dt` en vez de `Date.now()`. Es coherente con el bucle y evita saltos si la pestaña queda en segundo plano (`dt` está limitado).
- **Sí:** sin límite de animaciones concurrentes. Decisión del usuario. Con un `explode` por bloque se cumple sin código extra: el avance es un bucle sobre todos los bloques. La regla de la spec 01 de "un bloque por golpe" no cambia; la concurrencia surge al encadenar golpes en menos de 150 ms.
- **Sí:** la animación avanza también en `ready`, `won` y `lost`. Si no, se congelaría un bloque a medio explotar al perder la pelota.
- **Sí:** la victoria no espera a la animación. Decisión del usuario; el overlay es semitransparente y la explosión se ve debajo.
- **Sí:** reiniciar descarta las explosiones. Decisión del usuario.
- **No:** sonido de rotura. Decisión del usuario; va en una spec aparte con `ball-bounce.mp3`.
- **No:** nuevas constantes ni cambios en `assets/spritesheet.js`. Ya expone todo lo necesario.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Los frames de explosión (32×16) se escalan a 76×24, igual que el bloque, y el pixel art puede verse suavizado | Mismo escalado que ya usa `drawSprite` para los bloques, así que el aspecto es coherente. Si se ve borroso, se desactiva `imageSmoothingEnabled` en otra spec. |
| Un `dt` limitado a 0.05 s alarga la animación si el navegador va a menos de 20 fps | Aceptado: solo alarga la animación y no afecta a la jugabilidad. |

## Lo que **no** está en esta spec

- Sonido.
- Puntuación y récord.
- Bloque gris.
- Efectos adicionales (partículas, sacudida).
- Retraso de la victoria hasta el fin de la animación.

Cada uno de estos puntos, si se aborda, va en su propia spec.
